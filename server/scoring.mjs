import '../public/catalog.js'
export const duration=240*60*1000
export function check(ok,message='Доступ закрыт',code=403){
 if(!ok)throw Object.assign(new Error(message),{code})
}
export function validate(items,profile){
 const subjects=[0,2,1,...profiles[profile]]
 check(items.length===120&&new Set(items.map(q=>q.text)).size===120,'Неполный вариант',409)
 items.forEach((q,i)=>{
  const group=i<20?0:i<30?1:i<40?2:i<80?3:4
  const j=i%40
  const kind=i<40||j<30?'single':j<35?'match':'multi'
  check(q.subject===subjects[group]&&q.kind===kind&&q.text&&Array.isArray(q.options)&&new Set(q.options).size===q.options.length&&q.options.length>=4,'Ошибка структуры задания',409)
  check(Array.isArray(q.key)&&q.key.every(k=>Number.isInteger(k)&&k>=0&&k<q.options.length),'Ошибка ключа',409)
  check(kind==='match'?q.rows?.length===2&&q.key.length===2:kind==='single'?q.key.length===1:q.key.length>=1&&q.key.length<=3&&new Set(q.key).size===q.key.length,'Ошибка числа ответов',409)
 })
 for(const [i,n] of [[10,5],[15,5],[20,2],[22,3],[25,5],[65,5],[105,5]]){
  check(items[i].context&&items.slice(i,i+n).every(x=>x.context===items[i].context),'Ошибка контекста',409)
 }
}
export function points(q,a){
 if(!Array.isArray(a)||!a.length)return 0
 if(q.kind==='match')return Number(a[0]===q.key[0])+Number(a[1]===q.key[1])
 if(q.kind==='single')return Number(a.length===1&&a[0]===q.key[0])
 const selected=new Set(a)
 if(selected.size!==a.length||a.length>3)return 0
 const errors=q.key.filter(k=>!selected.has(k)).length+a.filter(x=>!q.key.includes(x)).length
 return Math.max(0,2-errors)
}
