import {strict as assert} from 'node:assert'
import {paper,inventory,latest,number,path} from './library.mjs'
import {points,duration} from './scoring.mjs'
import {existsSync} from 'node:fs'
assert.equal(duration,240*60*1000)
const ungraded=new Set()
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
  for(const subject of new Set(updated.map(q=>q.subject))){
   const block=updated.filter(q=>q.subject===subject)
   if(block.every(q=>!q.level)){
    ungraded.add([l,n,subject].join('/'))
   }else{
    const actual=['A','B','C'].map(level=>block.filter(q=>q.level===level).length)
    assert.deepEqual(actual,[.5,.3,.2].map(ratio=>block.length*ratio),'Check difficulty labels for '+[l,n,subject].join('/'))
   }
  }
  for(const [i,q] of updated.entries()){
   assert.equal(q.options.length,q.kind==='multi'?6:4,'Check option count for '+[l,p,n,i+1].join('/'))
   assert.equal(points(q,[]),0)
   if(q.kind==='match')assert.equal(points(q,[q.key[0],-1]),1)
   if(q.kind==='multi'){
    const near=q.key.length>1?q.key.slice(1):[...q.key,(q.key[0]+1)%q.options.length]
    assert.equal(points(q,near),1)
   }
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
console.log({count,latest,changed:changed.size,ungradedBlocks:ungraded.size})
