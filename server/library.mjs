import {readFileSync,existsSync} from 'node:fs'
import {validate,points} from './scoring.mjs'
const read=file=>JSON.parse(readFileSync(file,'utf8'))
export const full=v=>v===0||v>=101
export const number=v=>v===0?1:v-100
export function path(v,l,p){
 if(!Number.isInteger(v)||!(v===0||v>=1&&v<=30||v>=102&&v<=130)||!['ru','kk'].includes(l)||!Number.isInteger(p)||!profiles[p])return null
 if(!full(v))return '../trial/drafts/lit-'+String(v).padStart(2,'0')+'-'+l+'.json'
 return v===0&&p===0&&l==='ru'?'../trial/v1.json':'../trial/full/'+p+'/'+l+'/'+number(v)+'.json'
}
export const sprint=v=>Number.isInteger(v)&&v>=41&&v<=50
// Edition zero always reads the original files. Keep released patches immutable.
const releases=[null]
while(existsSync('../trial/editions/'+releases.length+'.json')){
 const patch=read('../trial/editions/'+releases.length+'.json')
 releases.push({...releases.at(-1),...patch})
}
export const latest=releases.length-1
export function paper(v,l,p,edition=latest){
 if(!Number.isInteger(edition)||edition<0||edition>latest)throw Error('Missing exam edition')
 if(sprint(v)){
  const i=v-41
  const pool=read('../trial/drafts/sprint-'+l+'.json')
  const base=paper(i+1,l,p)
  return [...[0,3,6].map(j=>base[(i+j)%10]),...profiles[p].map(subject=>pool[subject][i])]
 }
 const qs=read(path(v,l,p))
 if(full(v)){
  if(edition){
   const counts=new Map()
   for(const q of qs){
    const s=q.subject,i=(counts.get(s)||0)+1
    counts.set(s,i)
    const change=releases[edition][[l,number(v),s,i].join('/')]
    if(change){
     delete q.why
     delete q.explanation
     Object.assign(q,change)
    }
   }
  }
  validate(qs,p)
 }
 else if(qs.length!==10)throw Error('Incomplete practice')
 if(!qs.every(q=>(q.lang??'ru')===l))throw Error('Incorrect language')
 return qs
}
export function inventory(p,l){
 const tests=[],training=[],seen=new Set()
 for(const v of [0,...Array.from({length:29},(_,i)=>102+i),...Array.from({length:30},(_,i)=>i+1)]){
  if(!existsSync(path(v,l,p)))continue
  try{
   const signature=JSON.stringify(paper(v,l,p).map(q=>q.text).sort())
   if(seen.has(signature))continue
   seen.add(signature)
   ;(full(v)?tests:training).push(v)
  }catch{}
 }
 const short=[]
 if(existsSync('../trial/drafts/sprint-'+l+'.json')){
  for(let i=0;i<10;i++)if(training.includes(i+1)&&paper(41+i,l,p).every(q=>q?.lang===l))short.push(41+i)
 }
 return {tests,training,short}
}
export function demo(p,l,answers){
 if(!Number.isInteger(p)||!profiles[p]||!['ru','kk'].includes(l))throw Error('Invalid selection')
 const bank=read('../trial/demo30-'+l+'.json')
 const items=[0,2,1,...profiles[p]].flatMap(subject=>bank[subject].map(row=>({subject,row})))
 if(items.length!==30)throw Error('Invalid demo')
 return items.map(({subject,row:[q,choices,why,context]},id)=>{
  if(answers)return {id,correct:choices[0]===answers[id],answer:choices[0],why}
  const opts=[...choices]
  for(let i=opts.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]]}
  return {id,subject,q,opts,context}
 })
}
