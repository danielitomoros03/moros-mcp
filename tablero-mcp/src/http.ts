import { createServer as httpServer, type ServerResponse } from 'node:http'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'
import { createServer } from './server.js'
import { createService } from './service.js'
import type { Session } from './session.js'

const scope = 'tablero:manage'
type Options = {
  origin: string
  issuer: string
  clientId: string
  sessionForGoogleId: (id: string) => Promise<Session | null>
  keys?: JWTVerifyGetKey
}

function reply(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(data))
}

export function remoteServer({ origin, issuer, clientId, sessionForGoogleId, keys }: Options) {
  if (new URL(origin).origin !== origin || !origin.startsWith('https://') ||
      new URL(issuer).origin + '/' !== issuer || !issuer.startsWith('https://') || !clientId) {
    throw new Error('Expected HTTPS origin, HTTPS issuer with trailing slash and OAuth client ID')
  }
  const resource = origin + '/mcp'
  const metadata = '/.well-known/oauth-protected-resource'
  const challenge = 'Bearer resource_metadata="' + origin + metadata + '/mcp", scope="' + scope + '"'
  const jwks = keys ?? createRemoteJWKSet(new URL('.well-known/jwks.json', issuer))

  return httpServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    if (req.url === '/health' && req.method === 'GET') return reply(res, 200, { ok: true })
    if (req.method === 'GET' && [metadata, metadata + '/mcp'].includes(req.url ?? '')) {
      return reply(res, 200, {
        resource, authorization_servers: [issuer], scopes_supported: [scope],
        bearer_methods_supported: ['header'], resource_name: 'Tablero',
      })
    }
    if (req.url !== '/mcp') return reply(res, 404, {})
    if (req.headers.origin && ![origin, 'https://chatgpt.com'].includes(req.headers.origin)) {
      return reply(res, 403, {})
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return reply(res, 405, {})
    }
    const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1]
    const verified = token && await jwtVerify(token, jwks, {
      issuer, audience: resource, algorithms: ['RS256'], requiredClaims: ['exp', 'sub', 'iat'],
    }).catch(() => null)
    const claims = verified ? verified.payload : null
    const googleId = typeof claims?.sub === 'string' && /^google-oauth2\|(\d+)$/.exec(claims.sub)?.[1]
    if (!googleId || claims?.azp !== clientId) {
      res.setHeader('WWW-Authenticate', challenge)
      return reply(res, 401, { error: 'invalid_token' })
    }
    if (typeof claims.scope !== 'string' || !claims.scope.split(' ').includes(scope)) {
      res.setHeader('WWW-Authenticate', challenge + ', error="insufficient_scope"')
      return reply(res, 403, { error: 'insufficient_scope' })
    }

    try {
      const body: Buffer[] = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 65536) return reply(res, 413, {})
        body.push(chunk)
      }
      let message
      try { message = JSON.parse(Buffer.concat(body).toString()) }
      catch { return reply(res, 400, {}) }
      if (!message || Array.isArray(message) || typeof message !== 'object') return reply(res, 400, {})
      const session = await sessionForGoogleId(googleId)
      if (!session) return reply(res, 403, { error: 'tablero_account_required' })
      try {
        const server = createServer(createService({ db: session.db, uid: session.uid, via: 'chatgpt' }), scope)
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined, enableJsonResponse: true,
        })
        try {
          await server.connect(transport)
          await transport.handleRequest(req, res, message)
        } finally { await server.close() }
      } finally { await session.close() }
    } catch {
      if (!res.headersSent) reply(res, 503, { error: 'temporarily_unavailable' })
      else res.end()
    }
  })
}
