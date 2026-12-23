import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const objects = new Map()
const env = {
  SESSION_KEY: btoa('A'.repeat(32)),
  BUCKET: {
    async put(k,v){objects.set(k,v)},
    async head(k){return objects.has(k)},
    async get(k){return objects.has(k) && { arrayBuffer:async()=>objects.get(k).buffer }},
    async delete(k){objects.delete(k)}
  }
}
const origin='https://private.example.org'
function req(path,body,uid='one',method='POST') {
  const headers = {'content-type':'application/json',origin,'x-tablero':'connect'}
  if (uid) headers['oai-authenticated-user-id']=uid
  return worker.fetch(new Request(origin+path,{method,headers,body:JSON.stringify(body)}),env)
}
async function rpc(method,params={},user) {
  return (await (await req('/mcp',{id:1,jsonrpc:'2.0',method,params},user)).json()).result
}
assert.equal((await rpc('tools/list')).tools.length,9)
assert.equal((await rpc('server/discover')).supportedVersions[0],'2026-07-28')
assert.equal((await req('/connection',{},'')).status,401)
assert.match(await (await req('/',undefined,'one','GET')).text(),/Continuar con Google/)
let queries = 0
globalThis.fetch = async (url,options) => {
  if (String(url).startsWith('https://securetoken.googleapis.com/')) {
    assert.equal(options.body.get('refresh_token'),'private-refresh')
    return Response.json({id_token:'fake-id',refresh_token:'private-refresh',user_id:'me'})
  }
  assert.match(String(url),/firestore.googleapis.com.*runQuery/)
  assert.equal(new Headers(options.headers).get('Authorization'),'Bearer fake-id')
  queries++
  return Response.json([{document:{name:'projects/daniel-moros/databases/(default)/documents/boards/demo',
    fields:{name:{stringValue:'Ejemplo'},members:{mapValue:{fields:{me:{stringValue:'owner'}}}}},createTime:'2025-01-01T00:00:00Z',updateTime:'2025-01-01T00:00:00Z'}}])
}
const call={name:'list_boards',arguments:{}}
assert.equal((await req('/connection',{session:'private-refresh'})).status,200)
assert(!new TextDecoder().decode([...objects.values()][0]).includes('private-refresh'))
assert.match(await (await req('/',undefined,'one','GET')).text(),/Cuenta vinculada/)
assert.equal((await rpc('tools/call',call,'two')).isError,true)
assert.equal((await rpc('tools/call',{name:'get_card',arguments:{boardId:'a/b',cardId:'c'}})).isError,true)
const result = await rpc('tools/call',call)
assert.match(result.content[0].text,/Ejemplo/)
assert.equal(queries,1)
await req('/connection',{},'one','DELETE')
assert.equal((await rpc('tools/call',call)).isError,true)
assert.equal(objects.size,0)
console.log('OK discovery, login, encryption, isolation, validation, Firestore Lite, disconnect')
