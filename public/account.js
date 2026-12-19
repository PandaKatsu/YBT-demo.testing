const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let student=null,sessionPaper=null,screen=0,timer,pending=Promise.resolve(),finishing=false
async function api(action,data={}){
 const res=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Сервер недоступен. Повторите позже.')
 const json=await res.json()
 if(!res.ok)throw Error(json.error)
 return json
}
function message(e){document.querySelector('#status').textContent=e.message}
function countdown(){
 if(!sessionPaper)return
 const seconds=Math.max(0,Math.ceil((sessionPaper.end-Date.now()-sessionPaper.delta)/1000))
 document.querySelector('#left').textContent=new Date(seconds*1000).toISOString().slice(11,19)
 if(!seconds&&!finishing)submitPaper(true)
}
function mark(k,row){
 if(finishing)return
 const {items,answers,id}=sessionPaper,q=items[screen]
 if(q.kind==='single')answers[screen]=[k]
 else if(q.kind==='match'){
  answers[screen]??=[-1,-1]
  answers[screen][row]=k
 }else{
  const old=answers[screen]||[]
  if(!old.includes(k)&&old.length>=3)return
  answers[screen]=old.includes(k)?old.filter(i=>i!==k):[...old,k]
 }
 paint()
 const snapshot=structuredClone(answers)
 pending=pending.then(()=>api('save',{id,answers:snapshot})).then(()=>{document.querySelector('#status').textContent=t('Ответы сохранены','Жауаптар сақталды')}).catch(()=>message(Error('Не удалось сохранить. Проверь подключение и повтори выбор.')))
}
function paint(){
 const {items,answers}=sessionPaper,q=items[screen],a=answers[screen]||[]
 const options=row=>q.options.map((o,k)=>'<button class="wide answer '+((row==null?a.includes(k):a[row]===k)?'on':'')+'" onclick="mark('+k+','+row+')">'+safe(o)+'</button>').join('')
 const text=q.kind==='match'?q.rows.map((r,i)=>'<b>'+safe(r)+'</b>'+options(i)).join(''):(q.kind==='multi'?'<p>Выбери от одного до трёх ответов.</p>':'')+options(null)
 const count=Object.values(answers).filter(v=>v.length&&!v.includes(-1)).length
 root.innerHTML='<article id="quiz"><nav><b>'+names()[q.subject]+'</b><time id="left"></time></nav><progress value="'+count+'" max="'+items.length+'"></progress><select aria-label="Перейти к заданию" onchange="screen=this.selectedIndex;paint()">'+items.map((v,i)=>'<option '+(i===screen?'selected':'')+'>'+t('Задание ','Тапсырма ')+(i+1)+(answers[i]?.length&&!answers[i].includes(-1)?' ✓':'')+'</option>').join('')+'</select><p style="white-space:pre-wrap">'+safe(q.context||'')+'</p><h2>'+safe(q.text)+'</h2>'+text+'<nav><button onclick="screen--;paint()" '+(!screen?'disabled':'')+'>'+t('Назад','Артқа')+'</button><button class="go" onclick="screen++;paint()" '+(screen===items.length-1?'disabled':'')+'>'+t('Далее','Келесі')+' →</button></nav><button class="wide" onclick="submitPaper(false)">'+t('Завершить','Аяқтау')+' · '+count+' / '+items.length+'</button></article>'
 countdown()
}
async function submitPaper(expired){
 if(finishing||(!expired&&!confirm(t('Завершить тест? Изменить ответы будет нельзя.','Тестті аяқтайсыз ба? Жауаптарды өзгерте алмайсыз.'))))return
 finishing=true
 await pending
 try{
  const result=await api('finish',{id:sessionPaper.id,answers:sessionPaper.answers})
  clearInterval(timer);sessionPaper=null
  document.querySelector('#status').textContent=''
  reportCard(result)
 }catch(e){clearInterval(timer);finishing=false;message(e)}
}

function reportCard({score,sections,lang,max}){
 kk=lang==='kk'
 document.documentElement.lang=lang
 const weak=sections.filter(x=>x.earned<x.max).sort((a,b)=>a.earned/a.max-b.earned/b.max)
 root.innerHTML=`<article><b>${t('Результат пробника','Сынақ нәтижесі')}</b><h1>${score} / ${max}</h1>
 ${sections.map(x=>`<p>${names()[x.subject]} · ${x.earned} / ${x.max}</p><progress max="${x.max}" value="${x.earned}"></progress>`).join('')}
 <h3>${weak.length?t('С чего начать повторение','Қайталауды неден бастау керек'):t('Максимальный балл','Ең жоғары балл')}</h3>
 <ol>${weak.map(x=>`<li>${names()[x.subject]} · ${t('потеряно баллов','жоғалтқан балл')} — ${x.max-x.earned}</li>`).join('')}</ol>
 ${weak.some(x=>x.subject===1)&&student?.lang===lang?`<button class="wide" onclick="choosePractice()">${t('Выбрать тренировку по математической грамотности','Математикалық сауаттылық жаттығуын таңдау')}</button>`:''}
 <button class="go wide" onclick="cabinet()">${t('Мои пробники','Сынақтарым')}</button></article>`
}
function enter(){history.pushState(null,'','/account/');cabinet()}
function landing(){history.pushState(null,'','/');home()}
function fields(edit){
 const u=edit?student:{name:'',profile:pair}
 return `<label>${t('Имя или псевдоним','Аты-жөніңіз немесе лақап атыңыз')}<input name="display" maxlength="40" minlength="2" required value="${safe(u.name).replaceAll('"','&quot;')}"></label>
 <label>${t('Профильные предметы','Бейіндік пәндер')}<select name="profile">${pairs.map((p,i)=>`<option value="${i}" ${u.profile===i?'selected':''}>${p.map(j=>names()[j]).join(' + ')}</option>`).join('')}</select></label>
 <label>${t('Язык тестов','Тест тілі')}<select name="lang"><option value="ru">Русский</option><option value="kk" ${kk?'selected':''}>Қазақша</option></select></label>`
}
function profileForm(mode){
 const edit=mode==='edit',reg=mode==='signup'
 const title=edit?t('Изменить профиль','Профильді өзгерту'):reg?t('Регистрация','Тіркелу'):t('Вход','Кіру')
 root.innerHTML=`<form><article><b>YBT demo.testing / ${title}</b><h2>${edit?'@'+student.login:title}</h2>
 ${edit?'':`<label>Логин<input name="login" autocomplete="username" required minlength="3" maxlength="32" pattern="[a-zA-Z0-9_.\\-]{3,32}" placeholder="student_01"></label>
 <label>${t('Пароль','Құпиясөз')}<input name="password" type="password" autocomplete="${reg?'new':'current'}-password" required minlength="8" maxlength="128" placeholder="${t('Минимум 8 символов','Кемінде 8 таңба')}"></label>`}
 ${edit||reg?fields(edit):''}
 <p role="alert"></p><button class="wide go">${edit?t('Сохранить','Сақтау'):reg?t('Создать профиль','Профиль ашу'):title}</button>
 <button class="wide" type="button" onclick="${edit?'cabinet()':reg?"profileForm('login')":"profileForm('signup')"}">${edit?t('Отмена','Бас тарту'):reg?t('Уже есть аккаунт · Войти','Аккаунтым бар · Кіру'):t('Нет аккаунта · Регистрация','Аккаунтым жоқ · Тіркелу')}</button></article></form>`
 root.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  const f=e.target,v=Object.fromEntries(new FormData(f))
  try{await api(mode,{...v,name:v.display,profile:Number(v.profile)});await cabinet()}catch(err){f.querySelector('p').textContent=err.message}
 }
}
async function logout(){await api('logout');student=null;pair=0;landing()}
async function cabinet(){
 link.hidden=langBtn.hidden=true
 document.querySelector('#status').textContent=''
 try{
  student=await api('me')
  if(student.guest)return profileForm('signup')
  pair=student.profile;kk=student.lang==='kk';document.documentElement.lang=student.lang
  const runs=student.runs
  const list=done=>runs.filter(r=>(r.score!==null)===done).map(r=>`<button class="answer" onclick="launch('open',${r.id})">${isExam(r.variant)?t('ЕНТ','ҰБТ')+' №'+serial(r.variant)+' · '+pairs[r.profile].map(i=>names()[i]).join(' + '):isShort(r.variant)?t('Мини-тест','Шағын тест')+' №'+(r.variant-40)+' · '+pairs[r.profile].map(i=>names()[i]).join(' + '):names()[1]+' №'+r.variant} · ${r.lang.toUpperCase()} · ${done?r.score+' / '+(isExam(r.variant)?140:isShort(r.variant)?5:10):t('Продолжить','Жалғастыру')}<br><small>${new Date(r.deadline-(isExam(r.variant)?240:isShort(r.variant)?10:20)*60000).toLocaleString('ru-RU')}</small></button>`).join('')
  root.innerHTML=`<article id="dash"><nav><b>@${student.login}</b><button onclick="logout()">${t('Выйти','Шығу')}</button></nav>
 <h2>${safe(student.name)}</h2><p>${pairs[pair].map(i=>names()[i]).join(' + ')} · ${kk?'Қазақша':'Русский'}</p>
 <button onclick="profileForm('edit')">${t('Изменить профиль','Профильді өзгерту')}</button>
 <button onclick="landing()">${t('Главная','Басты бет')}</button>
 ${list(false)?'<h3>'+t('В процессе','Аяқталмаған')+'</h3>'+list(false):''}
 <h2>${t('Мои тесты','Тесттерім')}</h2>
 <div id="packs">${packPanel()}</div>
 <h3>${t('Короткие тренировки','Қысқа жаттығулар')}</h3>
 ${student.training.length?` <label for="v">${names()[1]} · 10 ${t('заданий','тапсырма')} · 20 мин</label><select id="v">${student.training.map(i=>`<option value="${i}">${t('Тренировка','Жаттығу')} №${i}</option>`).join('')}</select>
 <button class="go wide" onclick="launch('begin',Number(document.querySelector('#v').value))">${t('Начать тренировку','Жаттығуды бастау')} →</button>` : t('Скоро','Жақында')}
 <h2>${t('История результатов','Нәтижелер тарихы')}</h2>${list(true)||t('Здесь появятся завершённые тесты.','Аяқталған тесттер осында көрсетіледі.')}</article>`
 }catch(e){message(e)}
}
async function launch(action,id){
 try{
  const r=await api(action,action==='open'?{id}:{variant:id})
  if(r.score!=null)return reportCard(r)
  kk=r.lang==='kk'
  sessionPaper={...r,delta:r.now-Date.now()}
  screen=Math.max(0,r.items.findIndex((_,i)=>!r.answers[i]?.length||r.answers[i].includes(-1)))
  finishing=false;clearInterval(timer);timer=setInterval(countdown,1000);paint()
 }catch(e){message(e)}
}
if(typeof window!=='undefined')window.onpopstate=()=>location.reload()

async function choosePractice(){
 await cabinet()
 const picker=document.querySelector('#v')
 if(!picker)return
 const done=new Set(student.runs.filter(r=>r.lang===student.lang&&r.score!==null).map(r=>r.variant))
 const next=Array.from(picker.options).find(o=>!done.has(Number(o.value)))
 if(next)picker.value=next.value
 picker.focus()
 picker.scrollIntoView({block:'center'})
}

const isShort=v=>v>=41&&v<=50
const isExam=v=>v===0||v>=101
const serial=v=>v===0?1:v-100
function packPanel(){
 const tests=student.tests
 const short=(student.short||[]).slice(0,plan)
 const selected=tests.slice(0,plan)
 const completed=selected.filter(v=>student.runs.some(r=>r.profile===pair&&r.lang===student.lang&&r.variant===v&&r.score!==null)).length
 return `<b>${t('Полные пробники','Толық сынақтар')} · 120 / 140</b>
 <div class="tabs">${[3,5,10].map(n=>`<button aria-pressed="${n===plan}" class="${n===plan?'on':''}" onclick="plan=${n};document.getElementById('packs').innerHTML=packPanel()">${n} ${t(n===3?'теста':'тестов','тест')}</button>`).join('')}</div>
 <p>${t('Полных вариантов доступно','Қолжетімді толық нұсқа')} ${selected.length} / ${plan} · ${t('Завершено','Аяқталғаны')} ${completed}</p>
 <progress value="${completed}" max="${plan}"></progress>
 ${selected.map(v=>`<button class="go wide" onclick="launch('begin',${v})">${t('ЕНТ','ҰБТ')} №${serial(v)} · 120 ${t('заданий','тапсырма')} · 240 мин →</button>`).join('')}
 ${selected.length<plan?`<small>${t('В подготовке','Дайындалып жатыр')} · ${plan-selected.length}</small>`:''}
 ${tests.length>plan?`<details><summary>${t('Другие варианты','Басқа нұсқалар')}</summary>${tests.slice(plan).map(v=>`<button onclick="launch('begin',${v})">№${serial(v)}</button>`).join('')}</details>`:''}
 ${short.length?`<hr style="border:0;border-top:1px solid #dad6f4;margin:20px 0">
 <b>${t('Мини-тесты по профилю','Бейіндік шағын тесттер')} · ${short.length}</b>
 <p>${t('3 задания по математической грамотности и по одному на каждый профильный предмет. 10 минут.','Математикалық сауаттылықтан 3 тапсырма және әр бейіндік пәннен 1 тапсырма. 10 минут.')}</p>
 ${short.map(v=>{
 const runs=student.runs.filter(r=>r.variant===v&&r.lang===student.lang&&r.profile===pair)
 const last=runs[0]
 return `<button onclick="launch('begin',${v})">№${v-40} · ${!last?'▶':last.score===null?t('Продолжить','Жалғастыру'):last.score+'/5 ↻'}</button>`
 }).join(' ')}`:''}`
}
