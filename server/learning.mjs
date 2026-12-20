import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {randomUUID} from 'node:crypto'
const render=promisify(execFile)
const access=new Map()
import {DatabaseSync} from 'node:sqlite'
import {existsSync} from 'node:fs'
let index
export function lessons(query,user){
 const path='../books/sections.db'
 if(!existsSync(path))return {offline:true}
 const terms=String(query||'').toLowerCase().match(/[\p{L}\d]{2,40}/gu)?.slice(0,6).map(w=>w.length>6?w.replace(/(ические|ических|ическое|ическая|ический|иями|ий|ие|ный|ная|ые|ой|ия|ы|а)$/u,''):w)
 if(!terms?.length)return {hits:[]}
 index??=new DatabaseSync(path,{readOnly:true})
 const rows=index.prepare('SELECT rowid,title,heading,file,first,last FROM sections WHERE sections MATCH ? ORDER BY rank').all(terms.map(w=>'"'+w+'"*').join(' AND '))
 const unresolved=!!index.prepare('SELECT 1 FROM pending WHERE pending MATCH ? LIMIT 1').get(terms.map(w=>'"'+w+'"*').join(' AND '))
 const now=Date.now()
 for(const [id,entry] of access)if(entry.until<now)access.delete(id)
 const id=randomUUID()
 if(access.size>=256)access.delete(access.keys().next().value)
 access.set(id,{user,rows,until:now+3600000})
 return {id,unresolved,hits:rows.map(({title,heading,first,last})=>({title,heading,length:last-first+1}))}
}
export async function readSection({id,item,offset},user){
 const ticket=access.get(id)
 const row=Number.isInteger(item)&&ticket?.rows[item]
 if(!row||ticket.user!==user||ticket.until<Date.now()||!Number.isInteger(offset)||offset<0||offset>row.last-row.first||!/^[a-z0-9-]+[.]pdf$/i.test(row.file))throw Object.assign(Error('Повторите поиск / Қайта іздеңіз'),{status:400})
 const page=String(row.first+offset)
 const {stdout}=await render('pdftoppm',['-f',page,'-l',page,'-singlefile','-scale-to','1650','-jpeg','-jpegopt','quality=87','../books/'+row.file],{encoding:'buffer',maxBuffer:5000000,timeout:12500})
 return {image:stdout.toString('base64')}
}
const topics=[
 [/тригонометр|sin\s*[(αx]|cos\s*[(αx]|тангенс/i,'Тригонометрия','Тригонометрия'],
 [/логарифм|log[₂₃₄₅₁(]/i,'Логарифмы','Логарифмдер'],
 [/производн|туынды/i,'Производная','Туынды'],
 [/вероятност|ықтималдық/i,'Вероятность','Ықтималдық'],
 [/треугольник|үшбұрыш/i,'Треугольники','Үшбұрыштар'],
 [/ускорени|үдеу|скорост|жылдамдық/i,'Кинематика','Кинематика'],
 [/напряжени|кернеу|сил[ау] тока|ток күші/i,'Электрический ток','Электр тогы'],
 [/python|print\(/i,'Python','Python'],
 [/SELECT |SQL|дерекқор|баз[аыеу] данных/i,'Базы данных','Деректер қоры'],
 [/митоз/i,'Митоз','Митоз'],
 [/конституци/i,'Конституция','Конституция'],
 [/договор|шарт бойынша/i,'Договор','Шарт']
]
export function topic(q,lang){
 return topics.find(([pattern])=>pattern.test(q.text))?.[lang==='kk'?2:1]
}
