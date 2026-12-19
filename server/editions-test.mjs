import {strict as assert} from 'node:assert'
import {paper,inventory,latest,number,path} from './library.mjs'
import {points} from './scoring.mjs'
import {existsSync} from 'node:fs'
let count=0,changed=new Set()
for(const l of ['ru','kk'])for(let p=0;p<12;p++){
 const list=inventory(p,l).tests
 const seen=new Set()
 for(let n=1;n<=30;n++){
  const v=n===1?0:100+n
  if(!existsSync(path(v,l,p)))continue
  assert(list.includes(v))
  const original=paper(v,l,p,0),updated=paper(v,l,p)
  assert.equal(updated.reduce((sum,q)=>sum+points(q,q.key),0),140)
  for(const [i,q] of updated.entries()){
   const id=q.text.normalize('NFKC').replace(/\s+/g,' ')+JSON.stringify(q.rows||[])
   assert(!seen.has(id),'Duplicate in profile')
   seen.add(id)
   if(JSON.stringify(q)!==JSON.stringify(original[i])){
    assert.equal(q.subject,original[i].subject)
    assert.equal(q.kind,original[i].kind)
    assert(q.explanation?.length>10)
    changed.add([l,number(v),q.subject,q.text].join('/'))
   }
  }
  count++
 }
}
assert(count>0)
assert.throws(()=>paper(0,'ru',0,latest+1))
console.log({count,latest,changed:changed.size})
