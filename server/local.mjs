import {randomInt} from 'node:crypto'
import {lessons,topic,readSection} from './learning.mjs'
import {ready,explain} from './mentor.mjs'
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {points} from './scoring.mjs'
import {latest,paper,full,inventory,demo,sprint} from './library.mjs'
process.umask(0o077)
const db=new DatabaseSync(process.env.PROFILE_DB||'../profiles.sqlite')
db.exec(`
CREATE TABLE IF NOT EXISTS members(login TEXT PRIMARY KEY,name TEXT,profile INTEGER,lang TEXT,salt TEXT,secret BLOB);
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,login TEXT,until INTEGER);
CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY,login TEXT,variant INTEGER,lang TEXT,profile INTEGER,deadline INTEGER,answers TEXT,score INTEGER);
CREATE UNIQUE INDEX IF NOT EXISTS ongoing ON runs(login,variant,lang,profile) WHERE score IS NULL;
`)
if(!db.prepare('PRAGMA table_info(runs)').all().some(c=>c.name==='edition')){
 db.exec('ALTER TABLE runs ADD COLUMN edition INTEGER NOT NULL DEFAULT 0')
}
db.exec('CREATE TABLE IF NOT EXISTS packages(login TEXT PRIMARY KEY, size INTEGER NOT NULL, remaining INTEGER NOT NULL)')
const one=(sql,...p)=>db.prepare(sql).get(...p), run=(sql,...p)=>db.prepare(sql).run(...p)
const token=()=>randomBytes(32).toString('hex'),hash=x=>createHash('sha256').update(x).digest('hex')
const derive=(pw,salt)=>promisify(scrypt)(pw,salt,64,{N:65536,r:8,p:1,maxmem:96*1024*1024})
function need(ok,msg='Проверьте данные',status=400){if(!ok)throw Object.assign(Error(msg),{status})}
const limits=new Map()
setInterval(()=>{limits.clear();run('DELETE FROM sessions WHERE until<?',Date.now())},60000).unref()
async function api(req,res,act,b){
 if(act==='demo')return demo(b.profile,b.lang,b.answers)
 const ticket=req.headers['x-ybt-session']
 const sid=hash((typeof ticket==='string'&&/^[a-f0-9]{64}$/.test(ticket)?ticket:null)??req.headers.cookie?.match(/(?:^|; *)orleu=([a-f0-9]{64})/)?.[1]??'')
 const now=Date.now()
 const cookie=(v,age)=>res.setHeader('Set-Cookie','orleu='+v+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(/^localhost:|^127\.0\.0\.1:/.test(req.headers.host)?'':'; Secure'))
 const {name,lang,profile,password}=b
 const valid=()=>need(typeof name==='string'&&name.trim().length>=2&&name.length<=40&&Number.isInteger(profile)&&profiles[profile]&&['ru','kk'].includes(lang))
 if(['signup','login'].includes(act)){
  const login=typeof b.login==='string'?b.login.normalize('NFC').trim().toLowerCase():''
  const email=/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(login)
  need(login.length<=128&&(email||/^[\p{L}\p{M}\p{N}_.-]{3,40}$/u.test(login)), 'Введите почту или логин из 3–40 букв и цифр без пробелов')
  need(typeof password==='string'&&password.length>=8&&password.length<=128,'Пароль должен содержать от 8 до 128 символов')
  for(const key of [login,'*']){
   limits.set(key,(limits.get(key)||0)+1)
   need(limits.get(key)<(key==='*'?60:12),'Повторите через минуту',429)
  }
  const old=one('SELECT * FROM members WHERE login=?',login)
  const salt=old?.salt||token(),secret=await derive(password,salt)
  if(act==='signup'){
   valid()
   need(run('INSERT OR IGNORE INTO members VALUES(?,?,?,?,?,?)',login,name.trim(),profile,lang,salt,secret).changes,'Этот логин уже занят')
  }else need(old&&timingSafeEqual(secret,old.secret),'Неверный логин или пароль',401)
  const id=token()
  run('DELETE FROM sessions WHERE id=?',sid)
  run('INSERT INTO sessions VALUES(?,?,?)',hash(id),login,now+604800000)
  cookie(id,604800)
  return {session:id}
 }
 if(act==='logout'){run('DELETE FROM sessions WHERE id=?',sid);cookie('',0);return {}}
 const u=one('SELECT m.login,name,profile,lang FROM members m JOIN sessions s ON s.login=m.login WHERE s.id=? AND until>?',sid,now)
 if(!u&&act==='me')return {guest:true}
 need(u,'Войдите снова',401)
 const user=u.login
 if(act==='edit'){
  valid()
  run('UPDATE members SET name=?,profile=?,lang=? WHERE login=?',name.trim(),profile,lang,user)
  return {}
 }
 function result(r,finish=false){
  const qs=paper(r.variant,r.lang,r.profile,r.edition),answers=JSON.parse(r.answers)
  if(!finish&&now<r.deadline&&r.score===null)return {id:r.id,now,end:r.deadline,lang:r.lang,answers,items:qs.map(({text,options,kind,context,rows,subject})=>({text,options,kind,context,rows,subject}))}
  const sections=[]
  qs.forEach((q,i)=>{
   let s=sections.find(x=>x.subject===q.subject)
   if(!s){s={subject:q.subject,max:0,earned:0};sections.push(s)}
   s.max+=q.kind==='single'?1:2;s.earned+=points(q,answers[i])
  })
  const score=sections.reduce((a,s)=>a+s.earned,0)
  if(r.score===null)run('UPDATE runs SET score=? WHERE id=?',score,r.id)
  const missed=qs.flatMap((q,i)=>points(q,answers[i])<(q.kind==='single'?1:2)?[{i,subject:q.subject,skipped:!answers[i]?.length||answers[i].includes(-1)}]:[])
  const gaps=new Map()
  for(const {i,subject,skipped} of missed){
   const label=topic(qs[i],r.lang)
   if(!label)continue
   const key=subject+':'+label
   const gap=gaps.get(key)||{subject,label,skipped:0,wrong:0}
   gap[skipped?'skipped':'wrong']++
   gaps.set(key,gap)
  }
  return {topics:[...gaps.values()].sort((a,b)=>b.wrong-a.wrong||b.skipped-a.skipped),id:r.id,ai:ready(),missed,sections,score,lang:r.lang,max:full(r.variant)?140:sprint(r.variant)?5:10}
 }
 if(act==='lessons')return lessons(b.query,user,b)
 if(act==='readSection')return readSection(b,user)
 if(['me','pack','begin'].includes(act)){
  const set=inventory(u.profile,u.lang)
  const msg=(ru,kk)=>u.lang==='kk'?kk:ru
  db.exec('BEGIN IMMEDIATE')
  try{
   for(const r of db.prepare('SELECT * FROM runs WHERE login=? AND score IS NULL AND deadline<=?').all(user,now))result(r)
   const runs=db.prepare('SELECT id,variant,lang,profile,deadline,score FROM runs WHERE login=? ORDER BY id DESC').all(user)
   const pack=one('SELECT size,remaining FROM packages WHERE login=?',user)
   const used=new Set(runs.filter(r=>r.profile===u.profile).map(r=>r.variant))
   const pool=set.tests.filter(v=>!used.has(v))
   const active=runs.find(r=>full(r.variant)&&r.score===null)
   if(act==='me')return {...u,pack,available:pool.length,runs}
   if(act==='pack'){
    need(!active&&!pack?.remaining&&[3,5,10].includes(b.size)&&pool.length>=b.size,msg('Пакет недоступен','Пакет қолжетімсіз'),409)
    run('INSERT OR REPLACE INTO packages VALUES(?,?,?)',user,b.size,b.size)
    return {}
   }
   need(b.variant===undefined,msg('Выбор варианта закрыт','Нұсқа таңдауға болмайды'),409)
   if(active)return result(one('SELECT * FROM runs WHERE id=?',active.id))
   need(pack?.remaining&&pool.length,msg('Нет доступных пробников','Қолжетімді сынақ жоқ'),409)
   const v=pool[randomInt(pool.length)]
   const id=run("INSERT INTO runs(login,variant,lang,profile,deadline,answers,edition) VALUES(?,?,?,?,?,'{}',?)",user,v,u.lang,u.profile,now+240*60000,latest).lastInsertRowid
   const exam=result(one('SELECT * FROM runs WHERE id=?',id))
   run('UPDATE packages SET remaining=remaining-1 WHERE login=?',user)
   return exam
  }catch(e){db.exec('ROLLBACK');throw e}
  finally{if(db.isTransaction)db.exec('COMMIT')}
 }
 if(act==='practice'){
  const v=b.variant
  const set=inventory(u.profile,u.lang)
  need(Number.isInteger(v)&&!full(v))
  need((full(v)?set.tests:sprint(v)?set.short:set.training).includes(v),'Вариант ещё не готов',409)
  const params=[user,v,u.lang,u.profile]
  run("INSERT OR IGNORE INTO runs(login,variant,lang,profile,deadline,answers,edition) VALUES(?,?,?,?,?,'{}',?)",...params,now+(full(v)?240:sprint(v)?10:20)*60000,latest)
  return result(one('SELECT * FROM runs WHERE login=? AND variant=? AND lang=? AND profile=? AND score IS NULL',...params))
 }
 if(['review','retry','mentor'].includes(act)){
  const r=one('SELECT * FROM runs WHERE id=? AND login=? AND score IS NOT NULL',b.id,user)
  need(r,'Нет завершённой попытки',404)
  const q=paper(r.variant,r.lang,r.profile,r.edition)[b.i]
  need(Number.isInteger(b.i)&&q)
  const previous=JSON.parse(r.answers)[b.i]||[]
  const max=q.kind==='single'?1:2
  need(points(q,previous)<max)
  if(act==='review'){
   const {text,kind,rows,subject,options,context}=q
   return {text,kind,rows,subject,options,context,previous,max,earned:points(q,previous),ai:ready()}
  }
  const useOriginal=act==='mentor'&&Array.isArray(b.choice)&&!b.choice.length
  const a=useOriginal?previous.filter(i=>i>=0):b.choice
  need(useOriginal||Array.isArray(a)&&a.every(k=>Number.isInteger(k)&&k>=0&&k<q.options.length)&&
    (q.kind==='match'?a.length===2:a.length>=1&&a.length<=(q.kind==='multi'?3:1)&&new Set(a).size===a.length))
  if(act==='retry')return {earned:points(q,a),max,explanation:q.explanation||q.why||''}
  const k='mentor:'+user
  limits.set(k,(limits.get(k)||0)+1)
  need(limits.get(k)<=6,'Попробуйте через минуту',429)
  const message=await explain(q,a,r.lang,b.mode)
  need(message,'Учитель занят',503)
  return {message}
 }
 need(['open','save','finish'].includes(act))
 const r=one('SELECT * FROM runs WHERE id=? AND login=?',b.id,user)
 need(r,'Тест не найден',404)
 if(r.score===null&&now<r.deadline&&act!=='open'){
  const qs=paper(r.variant,r.lang,r.profile,r.edition)
  for(const [i,v] of Object.entries(b.answers)){
   const q=qs[i]
   need(/^\d{1,3}$/.test(i)&&q&&Array.isArray(v)&&v.length<=({single:1,multi:3,match:2})[q.kind]&&v.every(x=>Number.isInteger(x)&&x>=(q.kind==='match'?-1:0)&&x<q.options.length))
  }
  r.answers=JSON.stringify(b.answers)
  run('UPDATE runs SET answers=? WHERE id=?',r.answers,r.id)
  if(act==='save')return {}
 }
 return result(r,act==='finish')
}
createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 const path=req.url.split('?')[0]
 try{
  if(path.startsWith('/api/')){
   res.setHeader('Content-Type','application/json')
   need(req.method==='POST'&&req.headers['content-type']?.split(';')[0]==='application/json'&&(!req.headers['sec-fetch-site']||req.headers['sec-fetch-site']==='same-origin'),'Запрос отклонён',403)
   let data=''
   req.setEncoding('utf8')
   for await(const chunk of req){data+=chunk;need(data.length<16000)}
   res.end(JSON.stringify(await api(req,res,path.slice(5),JSON.parse(data))))
  }else{
   const p=path==='/'||['/account','/account/','/account/index.html','/trial.html'].includes(path)?'/index.html':path==='/start/'?'/start/index.html':path
   need(['/index.html','/start/index.html','/studio.css','/format.js','/catalog.js','/app.js','/account.js'].includes(p),'404',404)
   res.setHeader('Content-Type',p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8')
   res.end(readFileSync('public'+p))
  }
 }catch(e){res.statusCode=e.status||500;res.end(JSON.stringify({error:e.status?e.message:'Ошибка запроса'}))}
}).listen(Number(process.env.PORT||3000),'0.0.0.0')
