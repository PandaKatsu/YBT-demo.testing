import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {randomUUID} from 'node:crypto'
const render=promisify(execFile)
const access=new Map()
import {DatabaseSync} from 'node:sqlite'
import {existsSync,readFileSync,statSync} from 'node:fs'
let index
const aliases={'Қазақстан тарихы':'История Казахстана','История казахстана':'История Казахстана','Дүниежүзі тарихы':'Всемирная история','Құқық негіздері':'Основы права','Жаратылыстану':'Естествознание'}
let catalog,books={}
const compareTitles=new Intl.Collator('ru',{numeric:true}).compare
function loadCatalog(path){
 const source='../books/search-catalog.json'
 if(existsSync(source)&&statSync(source).mtimeMs>=statSync(path).mtimeMs){
  const data=JSON.parse(readFileSync(source,'utf8'))
  books=data.books
  return data.rows.map(r=>describe({...r,...books[r.file]}))
 }
 return index.prepare('SELECT rowid,title,heading,file,first,last FROM sections ORDER BY title,file,first').all().map(describe)
}
function describe(row){
 const name=row.title.split(' · ')[0]
 const subject=aliases[name]||name
 const grade=row.title.match(/· (\d+) (?:класс|сынып)/i)?.[1]
 const number=row.heading.match(/^§\s*(\d+(?:\.\d+)*)|^(\d+\.\d+)/i)
 return {subject,grades:grade?[grade]:[],...row,paragraph:number?.[1]||number?.[2]}
}
export function lessons(query,user,filters={}){
 const path='../books/sections.db'
 if(!existsSync(path))return {offline:true}
 index??=new DatabaseSync(path,{readOnly:true})
 catalog??=loadCatalog(path)
 let {subject='',grade=''}=filters
 let text=String(query||'').slice(0,90).toLowerCase().replace(/ё/g,'е')
 const marker=/(?:§|параграф)\s*№?\s*(\d+(?:[.,]\d+)*)/
 const paragraph=String(filters.paragraph||text.match(marker)?.[1]||'').replace(/^[§№]\s*/,'').trim().replace(',','.')
 text=text.replace(marker,'').replace(/(?:^|\s)(10|11|[1-9])\s*[-–]?\s*(?:сынып|класс)(?=\s|$)/u,(_,g)=>{grade||=g;return ' '}).trim()
 for(const label of [...Object.keys(aliases),...new Set(Object.values(books).map(b=>b.subject))]){
  const key=label.toLowerCase()
  if(text===key||text.startsWith(key+' ')){
   subject||=aliases[label]||label
   text=text.slice(key.length).trim()
   break
  }
 }
 const words=text.match(/[\p{L}\d]{2,40}/gu)||[]
 const terms=words.filter(w=>!['және','мен','по','для','как','что','это','деген','не'].includes(w)).slice(0,8).map(w=>{
  if(/^тригонометричес/.test(w))return 'тригонометричес'
  if(/^теңдеу/.test(w))return 'теңдеу'
  if(/^уравнени/.test(w))return 'уравнен'
  if(/^дискриминант/.test(w))return 'дискриминант'
  return w.length>5?w.replace(/(лардың|лердің|тардың|тердің|дардың|дердің|лары|лері|лар|лер|тар|тер|дар|дер|ның|нің|дың|дің|тың|тің|ими|ыми|ого|ами|ый|ые|ая|ой|ия|ий|ие|ях|ы|а)$/u,''):w
 })
 if(!terms.length&&!subject&&!grade&&!paragraph&&!filters.language)return {hits:[],total:0}
 const match=terms.map(w=>'"'+w+'"*').join(' AND ')
 const ranked=match?new Map(index.prepare('SELECT rowid FROM sections WHERE sections MATCH ? ORDER BY bm25(sections,1,0,15),rowid').all(match).map((r,i)=>[r.rowid,i])):null
 const accepts=r=>(!subject||r.subject===subject)&&(!grade||r.grades.includes(String(grade)))&&(!filters.language||r.lang===filters.language)
 const found=catalog.filter(r=>accepts(r)&&(!ranked||ranked.has(r.rowid))&&(!paragraph||r.paragraph===paragraph))
 function priority(r){
  const heading=r.heading.toLowerCase().replace(/ё/g,'е')
  return 4*Number(terms.length>0&&terms.every(w=>heading.includes(w)))+2*Number(r.lang===filters.lang)+Number(r.heading.startsWith('§')&&!!paragraph)
 }
 const scores=new Map(found.map(r=>[r,priority(r)]))
 found.sort((a,b)=>scores.get(b)-scores.get(a)||(ranked?ranked.get(a.rowid)-ranked.get(b.rowid):compareTitles(a.title,b.title)||a.first-b.first))
 const offset=Number.isSafeInteger(filters.start)&&filters.start>=0?filters.start:0
 const rows=found.slice(offset,offset+25)
 const unresolved=!!(match&&!paragraph&&!found.length&&index.prepare('SELECT DISTINCT file FROM pending WHERE pending MATCH ?').all(match).some(r=>books[r.file]&&accepts(books[r.file])))
 const now=Date.now()
 for(const [id,entry] of access)if(entry.until<now)access.delete(id)
 const id=randomUUID()
 if(access.size>=256)access.delete(access.keys().next().value)
 access.set(id,{user,rows,until:now+3600000})
 return {id,bookCount:new Set(found.map(r=>r.file)).size,total:found.length,unresolved,hits:rows.map(({title,heading,first,last})=>({title,heading,length:last-first+1}))}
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
