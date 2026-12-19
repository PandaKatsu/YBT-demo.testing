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
  assert.equal(items.length,5)
  for(index=0;index<5;index++){
   show();assert.equal(new Set(items[index].opts).size,4)
   answers[index]=items[index].opts[0]
  }
  await finish();assert(root.innerHTML.includes(' / 5'));assert.equal(kk,k)
  student={runs:[],lang:k?'kk':'ru',tests:[]}
  for(plan of [3,5,10])assert(packPanel().includes('0 / '+plan))
 }
})()`,{sample:demo,document:{querySelector:id=>dom[id]??={},documentElement:{}},scrollTo(){},setInterval(){},assert})
for(let p=0;p<12;p++)for(const l of ['ru','kk']){
 const data=inventory(p,l)
 for(const v of data.tests){
 const qs=paper(v,l,p)
 assert.equal(qs.reduce((a,q)=>a+points(q,q.key),0),140)
 }
}
console.log('24 demo paths and full paper totals OK')
})()
