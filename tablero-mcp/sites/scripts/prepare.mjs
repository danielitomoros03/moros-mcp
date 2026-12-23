import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
// Copy only the shared board logic. Never package the desktop OAuth configuration.
for (const name of ['ordering','service','server']) {
  const source = '../src/' + name + '.ts'
  const dest = 'worker/' + name + '.ts'
  if (existsSync(source)) {
    const code = readFileSync(source,'utf8')
      .replace("'firebase/firestore'", "'firebase/firestore/lite'")
      .replace("'@modelcontextprotocol/sdk/server/mcp.js'", "'./registry.js'")
    writeFileSync(dest,code)
  } else if (!existsSync(dest)) throw Error('Run from a checkout of moros-mcp before copying sites/')
}
mkdirSync('.openai',{recursive:true})
const path = '.openai/hosting.json'
const manifest = existsSync(path) ? JSON.parse(readFileSync(path,'utf8')) : {}
if (manifest.static) throw Error('Use a fresh Worker Site')
writeFileSync(path, JSON.stringify({...manifest,d1:null,r2:'BUCKET',capabilities:['mcp']},null,2)+'\n')
