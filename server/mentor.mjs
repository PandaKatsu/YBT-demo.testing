import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
const file=resolve('../tutor/qwen.gguf')
export const ready=()=>existsSync(file)&&existsSync('../tutor/engine.mjs')
let busy=false,engine
export async function explain(q,choice,lang,mode){
 if(busy||!ready())return null
 busy=true
 try{
  engine??=await import('../../tutor/engine.mjs')
  const task=mode==='hint'?'Give one guiding question without stating the answer.':'Explain why the verified answer follows, using one concrete step. If unsure say so.'
  const prompt=JSON.stringify({context:q.context?.slice(0,1400),question:q.text,rows:q.rows,verified:q.key.map(i=>q.options[i]),selected:choice.map(i=>q.options[i]),solution:q.explanation})
  return await engine.teach(file,task+' Respond only in '+(lang==='kk'?'Kazakh':'Russian')+', in at most 3 short sentences. Do not invent sources.',prompt)
 }finally{busy=false}
}
