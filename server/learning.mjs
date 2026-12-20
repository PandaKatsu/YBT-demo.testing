import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {randomUUID} from 'node:crypto'
const render=promisify(execFile)
const access=new Map()
import {DatabaseSync} from 'node:sqlite'
import {existsSync} from 'node:fs'
let index
const aliases={'Қазақстан тарихы':'История Казахстана','История казахстана':'История Казахстана','Дүниежүзі тарихы':'Всемирная история','Құқық негіздері':'Основы права','Жаратылыстану':'Естествознание'}
let catalog
function describe(row){
 const name=row.title.split(' · ')[0]
 const subject=aliases[name]||name
 const grade=row.title.match(/· (\d+) (?:класс|сынып)/i)?.[1]
 const number=row.heading.match(/^§\s*(\d+(?:\.\d+)*)|^(\d+\.\d+)/i)
 return {...row,subject,grade,paragraph:number?.[1]||number?.[2]}
}
export function lessons(query,user,filters={}){
 const path='../books/sections.db'
 if(!existsSync(path))return {offline:true}
 const {subject='',grade=''}=filters
 const text=String(query||'').slice(0,90).toLowerCase()
 const marker=/§\s*(\d+(?:\.\d+)*)/
 const paragraph=String(filters.paragraph||text.match(marker)?.[1]||'').replace(/^§\s*/,'').trim()
 const words=text.replace(marker,'').match(/[\p{L}\d]{2,40}/gu)||[]
 const terms=words.slice(0,8).map(w=>w.length>5?w.replace(/(ические|ических|ическое|ическая|ический|иями|ого|ами|ный|ная|ые|ой|ия|ий|ие|ях|ы|а)$/u,''):w)
 if(!terms.length&&!subject&&!grade&&!paragraph)return {hits:[],total:0}
 index??=new DatabaseSync(path,{readOnly:true})
 catalog??=index.prepare('SELECT rowid,title,heading,file,first,last FROM sections ORDER BY title,file,first').all().map(describe)
 const match=terms.map(w=>'"'+w+'"*').join(' AND ')
 const ranked=match?new Map(index.prepare('SELECT rowid FROM sections WHERE sections MATCH ? ORDER BY bm25(sections,1,2,15),rowid').all(match).map((r,i)=>[r.rowid,i])):null
 const found=catalog.filter(r=>(!ranked||ranked.has(r.rowid))&&(!subject||r.subject===subject)&&(!grade||r.grade===String(grade))&&(!paragraph||r.paragraph===paragraph))
 const priority=r=>Number(!!filters.lang&&r.title.includes(filters.lang==='kk'?'сынып':'класс'))+Number(r.heading.startsWith('§')&&!!paragraph)*2
 found.sort((a,b)=>priority(b)-priority(a)||(ranked?ranked.get(a.rowid)-ranked.get(b.rowid):0))
 const offset=Number.isSafeInteger(filters.start)&&filters.start>=0?filters.start:0
 const rows=found.slice(offset,offset+25)
 const unresolved=!!(match&&!subject&&!grade&&!paragraph&&index.prepare('SELECT 1 FROM pending WHERE pending MATCH ? LIMIT 1').get(match))
 const now=Date.now()
 for(const [id,entry] of access)if(entry.until<now)access.delete(id)
 const id=randomUUID()
 if(access.size>=256)access.delete(access.keys().next().value)
 access.set(id,{user,rows,until:now+3600000})
 return {id,total:found.length,unresolved,hits:rows.map(({title,heading,first,last})=>({title,heading,length:last-first+1}))}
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
