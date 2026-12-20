import {DatabaseSync} from 'node:sqlite'
import {existsSync} from 'node:fs'
let index
export function lessons(query){
 const path='../books/lessons.db'
 if(!existsSync(path))return {offline:true}
 const terms=String(query||'').toLowerCase().match(/[\p{L}\d]{2,40}/gu)?.slice(0,6).map(w=>w.length>6?w.replace(/(ические|ических|ическое|ическая|ический|иями|ий|ие|ный|ная|ые|ой|ия|ы|а)$/u,''):w)
 if(!terms?.length)return {hits:[]}
 index??=new DatabaseSync(path,{readOnly:true})
 const hits=index.prepare("SELECT title,page,section,snippet(lessons,0,'','','…',46) AS excerpt FROM lessons WHERE lessons MATCH ? ORDER BY rank LIMIT 12").all(terms.map(w=>'"'+w+'"*').join(' AND '))
 return {hits}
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
