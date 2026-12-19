import assert from 'node:assert/strict'
import worker from './gateway.mjs'
const origin='https://demo.example'
const env={ORIGIN_HOST:'origin.example',ACCESS_ID:'mock',ACCESS_SECRET:'mock',ASSETS:{fetch:r=>new Response(new URL(r.url).pathname)}}
const request=(path='/api/me',source=origin)=>new Request(origin+path,{method:'POST',headers:{Origin:source,'Content-Type':'application/json'},body:'{}'})
assert.equal(await (await worker.fetch(new Request(origin+'/account/'),env)).text(),'/')
assert.equal((await worker.fetch(request('/api/me','https://other.example'),env)).status,403)
assert.equal((await worker.fetch(request('/api/private'),env)).status,404)
assert.equal((await worker.fetch(request(),{})).status,503)
const original=globalThis.fetch
try{
 globalThis.fetch=async(url,opts)=>{
  assert.equal(url,'https://origin.example/api/me')
  assert.equal(opts.headers.get('CF-Access-Client-Secret'),'mock')
  return original('http://localhost:3001/api/me',{...opts,duplex:'half'})
 }
 const response=await worker.fetch(request(),env)
 assert.equal(response.status,200)
 assert.equal((await response.json()).guest,true)
 assert.match(response.headers.get('cache-control'),/no-store/)
}finally{globalThis.fetch=original}
console.log('Gateway OK')
