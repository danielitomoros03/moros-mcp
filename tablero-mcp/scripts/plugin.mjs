import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

function https(name) {
  const url = new URL(process.env[name])
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw Error(name)
  return url
}
const origin = https('PUBLIC_ORIGIN')
const issuer = https('AUTH0_ISSUER')
const clientId = process.env.AUTH0_CLIENT_ID
if (origin.pathname !== '/' || issuer.pathname !== '/' || !/^[\w-]+$/.test(clientId ?? '')) {
  throw Error('Check PUBLIC_ORIGIN, AUTH0_ISSUER and AUTH0_CLIENT_ID')
}
const auth = {
  type: 'oauth',
  authorizationUrl: new URL('/authorize', issuer).href,
  tokenUrl: new URL('/oauth/token', issuer).href,
  client: { mode: 'provided', clientId },
  baseScopes: ['tablero:manage'],
}
const manifest = JSON.parse(readFileSync('plugin/plugin.json', 'utf8'))
manifest.interface.privacyPolicyURL = https('PRIVACY_URL').href
manifest.interface.termsOfServiceURL = https('TERMS_URL').href
const dir = mkdtempSync(join(tmpdir(), 'tablero-plugin-'))
mkdirSync(join(dir, '.codex-plugin'))
mkdirSync(join(dir, 'assets'))
copyFileSync('plugin/icon.png', join(dir, 'assets/icon.png'))
writeFileSync(join(dir, '.codex-plugin/plugin.json'), JSON.stringify(manifest, null, 2))
writeFileSync(join(dir, '.mcp.json'), JSON.stringify({
  mcpServers: { tablero: { url: origin.origin + '/mcp', extensions: { 'com.openai': { auth } } } },
}, null, 2))
mkdirSync('dist', { recursive: true })
const archive = join(dir, 'tablero.zip')
execFileSync('zip', ['-q', archive, '.codex-plugin/plugin.json', '.mcp.json', 'assets/icon.png'], { cwd: dir })
copyFileSync(archive, resolve('dist/tablero.zip'))
