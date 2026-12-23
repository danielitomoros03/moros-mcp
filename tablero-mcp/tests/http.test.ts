import { getAuth } from 'firebase-admin/auth'
import { googleSessions } from '../src/google-session.js'
import { once } from 'node:events'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { generateKeyPair, SignJWT } from 'jose'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { remoteServer } from '../src/http.js'
import { clearAll, ensureAuthUsers, seed, signInAs, testDb, testConfig } from './seed.js'

const origin = 'https://tablero.example.org'
const issuer = 'https://login.example.org/'
const { publicKey, privateKey } = await generateKeyPair('RS256')
const server = remoteServer({
  origin, issuer, clientId: 'test', keys: async () => publicKey,
  async sessionForGoogleId(id) {
    if (id === '1') return signInAs('me')
    if (id === '2') return signInAs('other')
    return null
  },
})
let url: string
beforeAll(async () => {
  const db = testDb()
  await ensureAuthUsers()
  await clearAll()
  await seed(db)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const addr = server.address()
  if (!addr || typeof addr === 'string') throw Error()
  url = 'http://127.0.0.1:' + addr.port
})
afterAll(() => { server.close() })

function token(overrides = {}) {
  return new SignJWT({
    iss: issuer, aud: origin + '/mcp', sub: 'google-oauth2|1', azp: 'test',
    scope: 'tablero:manage', exp: Math.floor(Date.now()/1000) + 120, ...overrides,
  }).setIssuedAt().setProtectedHeader({ alg: 'RS256' }).sign(privateKey)
}

it('advertises the protected resource and challenges anonymous clients', async () => {
  const result = await fetch(url + '/mcp', { method: 'POST' })
  expect(result.status).toBe(401)
  expect(result.headers.get('www-authenticate')).toContain('/.well-known/oauth-protected-resource/mcp')
  const metadata = await fetch(url + '/.well-known/oauth-protected-resource/mcp')
  expect(await metadata.json()).toMatchObject({ resource: origin + '/mcp', authorization_servers: [issuer] })
})

it.each([
  [{ azp: 'wrong' }, 401], [{ aud: 'wrong' }, 401], [{ iss: 'wrong' }, 401],
  [{ exp: 1 }, 401], [{ sub: 'auth0|1' }, 401], [{ scope: 'openid' }, 403],
  [{ sub: 'google-oauth2|9' }, 403],
] as const)('rejects %o', async (claims, status) => {
  const response = await fetch(url + '/mcp', {
    method: 'POST', headers: { authorization: 'Bearer ' + await token(claims) }, body: '{}',
  })
  expect(response.status).toBe(status)
})

it('isolates simultaneous clients and enforces board roles', async () => {
  async function connect(id: string) {
    const client = new Client({ name: 'tester', version: '1' })
    await client.connect(new StreamableHTTPClientTransport(new URL(url + '/mcp'), {
      requestInit: { headers: { Authorization: 'Bearer ' + await token({ sub: 'google-oauth2|' + id }) } },
    }))
    return client
  }
  const [me, other] = await Promise.all([connect('1'), connect('2')])
  try {
    const { tools } = await me.listTools()
    expect(tools).toHaveLength(9)
    expect(tools.every(t => t._meta?.securitySchemes)).toBe(true)
    const call = { name: 'add_comment', arguments: { boardId: 'b1', cardId: 'A', text: 'Remote test' } }
    const [allowed, denied] = await Promise.all([me.callTool(call), other.callTool(call)])
    expect(allowed.isError).toBeFalsy()
    expect(denied.isError).toBe(true)
    const detail = await me.callTool({ name: 'get_card', arguments: { boardId: 'b1', cardId: 'A' } })
    expect(JSON.stringify(detail)).toContain('chatgpt')
  } finally { await Promise.all([me.close(), other.close()]) }
}, 20000)

it('maps a linked Google identity and rejects a disabled account', async () => {
  const auth = getAuth()
  const user = await auth.createUser({ email: 'remote@example.com', emailVerified: true })
  try {
    const sessionFor = googleSessions(auth, testConfig)
    await auth.updateUser(user.uid, { providerToLink: { providerId: 'google.com', uid: '921456' } })
    const session = await sessionFor('921456')
    expect(session?.uid).toBe(user.uid)
    await session?.close()
    await auth.updateUser(user.uid, { disabled: true })
    expect(await sessionFor('921456')).toBeNull()
    expect(await sessionFor('123456')).toBeNull()
  } finally { await auth.deleteUser(user.uid) }
})
