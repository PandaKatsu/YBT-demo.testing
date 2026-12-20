const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
;(async()=>{
const {demo,inventory,paper}=await import('./server/library.mjs')
const {points}=await import('./server/scoring.mjs')
const dom={}
const src=['catalog','account','app'].map(s=>fs.readFileSync('public/'+s+'.js','utf8')).join('\n')
await vm.runInNewContext(src+`
api=async(_,b)=>sample(b.profile,b.lang,b.answers)
;(async()=>{
 for(const k of [true,false])for(let i=0;i<12;i++){
  kk=k;pair=i;home();await start()
  assert.equal(items.length,30)
  assert.equal(new Set(items.map(x=>x.id)).size,30)
  assert.equal(new Set(items.map(x=>x.q)).size,30)
  assert(items.every(x=>!('why' in x||'answer' in x||'key' in x)))
  const lang=k?'kk':'ru'
  const skipped=sample(i,lang,{})
  assert(skipped.every((r,j)=>!r.correct&&r.why&&items[j].opts.includes(r.answer)))
  const all=Object.fromEntries(skipped.map(r=>[r.id,r.answer]))
  assert(sample(i,lang,all).every(r=>r.correct))
  for(index=0;index<30;index++){
   show();assert.equal(new Set(items[index].opts).size,4)
   answers[index]=items[index].opts[0]
  }
  await finish();assert(root.innerHTML.includes(' / 30'));assert.equal(kk,k)
  student={runs:[],lang:k?'kk':'ru',tests:[]}
  student.available=8
  assert(/data-size="10"[^>]*disabled/.test(packPanel()))
  for(plan of [3,5,10]){
   student.pack={size:plan,remaining:2}
   assert(packPanel().includes('2 / '+plan))
  }
 }
})()`,{sample:demo,document:{querySelector:id=>dom[id]??={},documentElement:{}},scrollTo(){},setInterval(){},assert})
for(let p=0;p<12;p++)for(const l of ['ru','kk']){
 const data=inventory(p,l)
 assert(data.tests.length>=8)
 if(l==="ru")assert.deepEqual(data.tests,inventory(p,"kk").tests)
 for(const v of data.tests){
 const qs=paper(v,l,p)
 assert.equal(qs.length,120)
 assert.deepEqual(qs.map(q=>q.subject),[0,2,1,...profiles[p]].flatMap((s,i)=>Array([20,10,10,40,40][i]).fill(s)))
 qs.forEach((q,i)=>{
  const slot=i%40
  const kind=i<40||slot<30?'single':slot<35?'match':'multi'
  assert.equal(q.kind,kind)
  assert.equal(q.options.length,kind==='multi'?6:4)
  if(kind==='match')assert.equal(q.rows.length,2)
 })
 assert.equal(qs.reduce((a,q)=>a+points(q,q.key),0),140)
 }
}
console.log('24 demo paths and full paper totals OK')
})()
