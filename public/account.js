const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let student=null,sessionPaper=null,screen=0,timer,pending=Promise.resolve(),finishing=false
let tabSession=''
try{tabSession=sessionStorage.getItem('ybt-session')||''}catch{}
function retain(id=''){
 tabSession=id
 try{if(id)sessionStorage.setItem('ybt-session',id);else sessionStorage.removeItem('ybt-session')}catch{}
}
async function api(action,data={}){
 const headers={'Content-Type':'application/json'}
 if(tabSession)headers['X-YBT-Session']=tabSession
 let res
 try{res=await fetch('/api/'+action,{method:'POST',credentials:'same-origin',headers,body:JSON.stringify(data),signal:AbortSignal.timeout(action==="mentor"?85000:15000)})}
 catch{throw Error(t('Нет связи с сервером. Проверь интернет и повтори.','Сервермен байланыс жоқ. Интернетті тексеріңіз.'))}
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error(t('Открой сайт в отдельной вкладке и проверь вход в ChatGPT.','Сайтты жеке қойындыда ашып, ChatGPT жүйесіне кіріңіз.'))
 const json=await res.json()
 if(!res.ok)throw Error(json.error||t('Не удалось выполнить запрос','Сұрау орындалмады'))
 if(action==='logout'||json.guest)retain()
 if(json.session){
  const fallback=json.session
  retain()
  try{if((await api('me')).guest)retain(fallback)}catch{retain(fallback)}
  delete json.session
 }
 return json
}
function message(e){document.querySelector('#status').textContent=e.message}
function countdown(){
 if(!sessionPaper)return
 const seconds=Math.max(0,Math.ceil((sessionPaper.end-Date.now()-sessionPaper.delta)/1000))
 const clock=document.querySelector('#left')
 clock.dateTime='PT'+seconds+'S'
 clock.textContent=(seconds<=300?'⚠ ':'')+new Date(seconds*1000).toISOString().slice(11,19)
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
 const index=(row??0)*q.options.length+k
 document.querySelectorAll('#quiz .answer')[index]?.focus({preventScroll:true})
 queueSave()
}
let saveRevision=0
function queueSave(){
 if(!sessionPaper||finishing)return
 const paper=sessionPaper,revision=++saveRevision
 const status=document.querySelector('#status')
 const snapshot=structuredClone(paper.answers)
 status.textContent=t('Сохраняем ответы…','Жауаптар сақталуда…')
 pending=pending.then(async()=>{
  if(paper!==sessionPaper||revision!==saveRevision)return
  try{
   const result=await api('save',{id:paper.id,answers:snapshot})
   if(paper!==sessionPaper||revision!==saveRevision)return
   if(result.score!=null){
    if(finishing)return
    clearInterval(timer);sessionPaper=null;status.textContent=''
    reportCard(result)
    return
   }
   status.textContent=t('Ответы сохранены','Жауаптар сақталды')
  }catch{
   if(paper!==sessionPaper||revision!==saveRevision)return
   status.textContent=t('Ответы не сохранены. Проверь подключение. ','Жауаптар сақталмады. Байланысты тексер. ')
   const retry=document.createElement('button')
   retry.id='retrySave'
   retry.textContent=t('Сохранить ещё раз','Қайта сақтау')
   retry.onclick=queueSave
   status.append(retry)
  }
 })
}
function answered(v){return !!v?.length&&!v.includes(-1)}
function nextBlank(){
 const {items,answers}=sessionPaper
 for(let step=1;step<=items.length;step++){
  const i=(screen+step)%items.length
  if(!answered(answers[i])){goToQuestion(i);return}
 }
}
function subjectLinks(items,answers){
 if(items.length!==120)return ''
 const groups=new Map()
 items.forEach((item,i)=>{
  const key=item.subject
  if(!groups.has(key))groups.set(key,{first:i,blank:null,count:0,total:0})
  const g=groups.get(key)
  g.total++
  if(answered(answers[i]))g.count++
  else g.blank??=i
 })
 return `<details id="subjects"><summary style="padding:12px 0;cursor:pointer">${t('Перейти к предмету','Пәнге өту')}</summary>
 ${Array.from(groups,([subject,g])=>`<button class="wide" ${subject===items[screen].subject?'aria-current="true"':''} onclick="goToQuestion(${g.blank??g.first})">${subject===items[screen].subject?'● ':''}${names()[subject]} · ${g.count} / ${g.total}</button>`).join('')}</details>`
}
function goToQuestion(i){
 if(!sessionPaper||finishing||i<0||i>=sessionPaper.items.length)return
 screen=i
 paint()
 window.scrollTo(0,0)
 document.querySelector('#quiz h2').focus({preventScroll:true})
}
function questionLanguage(subject,language){
 return ({10:'en',12:'kk',13:'kk',14:'ru',15:'ru'})[subject]??language
}
function paint(){
 const {items,answers}=sessionPaper,q=items[screen],a=answers[screen]||[]
 const options=row=>q.options.map((o,k)=>{
  const selected=row==null?a.includes(k):a[row]===k
  const locked=q.kind==='multi'&&!selected&&a.length>=3
  return `<button class="wide answer ${selected?'on':''}" aria-pressed="${selected}" ${locked?'disabled':''} onclick="mark(${k},${row})">${safe(o)}</button>`
 }).join('')
 const hint=a.length===3?t('Сними один ответ, чтобы выбрать другой.','Басқасын таңдау үшін бір жауапты алып таста.'):t('Выбери от одного до трёх ответов.','Бірден үшке дейін жауап таңда.')
 const matchHint=`<p id="matchHint" role="status">${t('Выбери по одному ответу в каждой строке.','Әр жолдан бір жауап таңда.')} · ${a.filter(k=>k>=0).length} / 2</p>`
 const text=q.kind==='match'?matchHint+q.rows.map((r,i)=>`<div role="group" aria-labelledby="row${i}"><b id="row${i}">${safe(r)}</b>${options(i)}</div>`).join(''):(q.kind==='multi'?`<p id="multiHint" role="status">${hint} · ${a.length} / 3</p>`:'')+options(null)
 const count=Object.values(answers).filter(answered).length
 root.innerHTML='<article id="quiz"><nav><b>'+names()[q.subject]+'</b><time id="left" role="timer" aria-label="'+t('Осталось времени','Қалған уақыт')+'"></time></nav><progress aria-label="'+t('Заданий с ответом','Жауап берілген тапсырмалар')+'" value="'+count+'" max="'+items.length+'"></progress>'+subjectLinks(items,answers)+'<select aria-label="'+t('Перейти к заданию','Тапсырмаға өту')+'" onchange="goToQuestion(this.selectedIndex)">'+items.map((v,i)=>'<option '+(i===screen?'selected':'')+'>'+t('Задание ','Тапсырма ')+(i+1)+(answered(answers[i])?' ✓':'')+'</option>').join('')+'</select>'+(count<items.length?'<button id="nextBlank" onclick="nextBlank()">'+t('К пропущенному заданию','Жауап берілмеген тапсырмаға өту')+' · '+(items.length-count)+'</button>':'')+'<p style="white-space:pre-wrap">'+safe(q.context||'')+'</p><h2 tabindex="-1" style="white-space:pre-wrap;overflow-wrap:anywhere">'+safe(q.text)+'</h2>'+text+'<nav><button onclick="goToQuestion(screen-1)" '+(!screen?'disabled':'')+'>'+t('Назад','Артқа')+'</button><button class="go" onclick="goToQuestion(screen+1)" '+(screen===items.length-1?'disabled':'')+'>'+t('Далее','Келесі')+' →</button></nav><button class="wide" onclick="submitPaper(false)">'+t('Завершить','Аяқтау')+' · '+count+' / '+items.length+'</button></article>'
 const contentLang=questionLanguage(q.subject,document.documentElement.lang)
 for(const node of root.querySelectorAll('#quiz > p:not([role]), #quiz h2, #quiz [role=group], #quiz .answer')){
  node.lang=contentLang
 }
 countdown()
}
async function submitPaper(expired){
 const left=sessionPaper.items.length-Object.values(sessionPaper.answers).filter(answered).length
 if(finishing||(!expired&&!confirm((left?t('Без ответа осталось заданий: ','Жауап берілмеген тапсырмалар саны: ')+left+'. ':'')+t('Завершить тест? Изменить ответы будет нельзя.','Тестті аяқтайсыз ба? Жауаптарды өзгерте алмайсыз.'))))return
 finishing=true
 await pending
 try{
  const result=await api('finish',{id:sessionPaper.id,answers:sessionPaper.answers})
  clearInterval(timer);sessionPaper=null
  document.querySelector('#status').textContent=''
  reportCard(result)
 }catch(e){clearInterval(timer);finishing=false;message(e)}
}

function reportCard(run){
 const {score,sections,lang,max}=run
 kk=lang==='kk'
 document.documentElement.lang=lang
 const weak=sections.filter(x=>x.earned<x.max).sort((a,b)=>a.earned/a.max-b.earned/b.max)
 root.innerHTML=`<article><b>${max===140?t('Результат пробника','Сынақ нәтижесі'):max===5?t('Результат мини-теста','Шағын тест нәтижесі'):t('Результат тренировки','Жаттығу нәтижесі')}</b><h1 id="resultScore" tabindex="-1">${score} / ${max}</h1>
 ${sections.map(x=>`<p>${names()[x.subject]} · ${x.earned} / ${x.max}</p><progress aria-label="${safe(names()[x.subject])}" max="${x.max}" value="${x.earned}"></progress>`).join('')}
 <h3>${weak.length?t('С чего начать повторение','Қайталауды неден бастау керек'):t('Максимальный балл','Ең жоғары балл')}</h3>
 ${weak.length?`<p id="studyPlan">${t('Начни с предмета, где доля набранных баллов ниже всего.','Ең аз балл пайызын жинаған пәннен баста.')} <strong>${safe(names()[weak[0].subject])}</strong> · ${Math.round(100*weak[0].earned/weak[0].max)}%. ${t('Разбери одну ошибку, запиши правило и завтра реши похожее задание без подсказок.','Бір қатені талдап, ережені жаз. Ертең ұқсас тапсырманы көмексіз орында.')}</p>`:''}
 ${errorsPanel(run)}
 <ol>${weak.map(x=>`<li>${names()[x.subject]} · ${t('потеряно баллов','жоғалтқан балл')} — ${x.max-x.earned}</li>`).join('')}</ol>
 ${weak.some(x=>x.subject===1)&&student?.lang===lang?`<button class="wide" onclick="choosePractice()">${t('Выбрать тренировку по математической грамотности','Математикалық сауаттылық жаттығуын таңдау')}</button>`:''}
 ${max===140&&student?.lang===lang&&student.short?.length&&pairs[student.profile].every(id=>sections.some(x=>x.subject===id))&&weak.some(x=>pairs[student.profile].includes(x.subject))?`<button class="wide" onclick="repeatProfile()">${t('Повторить профильные предметы · 5 заданий','Бейіндік пәндерді қайталау · 5 тапсырма')}</button>`:''}
 <button class="go wide" onclick="cabinet()">${t('Мои пробники','Сынақтарым')}</button></article>`
 bindReview(run)
 root.querySelector('#resultScore').focus()
}
function enter(mode='signup'){history.pushState(null,'','/account/'+(mode==='login'?'?login':''));cabinet(mode)}
function landing(){history.pushState(null,'','/');home()}
function fields(edit){
 const u=edit?student:{name:'',profile:pair}
 return `<label>${t('Имя или псевдоним','Аты-жөніңіз немесе лақап атыңыз')}<input name="display" maxlength="40" minlength="2" required value="${safe(u.name).replaceAll('"','&quot;')}"></label>
 <label>${t('Профильные предметы','Бейіндік пәндер')}<select name="profile">${pairs.map((p,i)=>`<option value="${i}" ${u.profile===i?'selected':''}>${p.map(j=>names()[j]).join(' + ')}</option>`).join('')}</select></label>
 <label>${t('Язык тестов','Тест тілі')}<select name="lang"><option value="ru">Русский</option><option value="kk" ${kk?'selected':''}>Қазақша</option></select></label>`
}
function profileForm(mode){
 document.body.dataset.page='account'
 window.scrollTo(0,0)
 const edit=mode==='edit',reg=mode==='signup'
 const title=edit?t('Изменить профиль','Профильді өзгерту'):reg?t('Регистрация','Тіркелу'):t('Вход','Кіру')
 root.innerHTML=`<form><article><a href="/" class="back">← ${t('На главную','Басты бет')}</a><b>${t('Личный кабинет','Жеке кабинет')}</b><h2>${edit?safe(student.login):title}</h2>
 ${edit?'':`<p>${reg?t('Сохраняй ответы, продолжай тесты и следи за результатами.','Жауаптарыңды сақта, тестті жалғастыр және нәтижелеріңді бақыла.'):t('Введи данные своего профиля.','Профиль деректерін енгізіңіз.')}</p>
 <label>${t('Логин или почта','Логин немесе пошта')}<input name="login" aria-describedby="loginHint" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="128" placeholder="student_01"></label>
 <small id="loginHint">${t('Введи адрес почты или логин длиной 3–40 символов. Можно использовать буквы, цифры, точку, дефис и подчёркивание.','Пошта мекенжайын немесе ұзындығы 3–40 таңба болатын логинді енгіз. Әріптер, цифрлар, нүкте, дефис пен төменгі сызықша қолдануға болады.')}</small>
 <label>${t('Пароль','Құпиясөз')}<span class="pwd"><input name="password" type="password" autocomplete="${reg?'new':'current'}-password" required minlength="8" maxlength="128" placeholder="${t('Минимум 8 символов','Кемінде 8 таңба')}"><button type="button" class="reveal" onclick="const i=this.previousElementSibling;i.type=i.type==='password'?'text':'password';this.textContent=i.type==='text'?t('Скрыть','Жасыру'):t('Показать','Көрсету')">${t('Показать','Көрсету')}</button></span></label>`}
 ${edit||reg?fields(edit):''}
 <p role="alert" aria-live="polite"></p><button class="wide go">${edit?t('Сохранить','Сақтау'):reg?t('Создать профиль','Профиль ашу'):title}</button>
 <button class="wide switch" type="button" onclick="${edit?'cabinet()':reg?"profileForm('login')":"profileForm('signup')"}">${edit?t('Отмена','Бас тарту'):reg?t('Уже есть аккаунт · Войти','Аккаунтым бар · Кіру'):t('Нет аккаунта · Регистрация','Аккаунтым жоқ · Тіркелу')}</button></article></form>`
 root.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  const f=e.target,v=Object.fromEntries(new FormData(f))
  const err=f.querySelector('[role=alert]'),btn=f.querySelector('.go')
  err.textContent=''
  if(!edit){
   const field=f.elements.login
   const id=v.login.normalize('NFC').trim().toLowerCase()
   const mail=/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(id)
   field.removeAttribute('aria-invalid')
   if(id.length>128||(!mail&&!/^[\p{L}\p{M}\p{N}_.-]{3,40}$/u.test(id))){
    field.setAttribute('aria-invalid','true')
    err.textContent=id.includes('@')?t('Проверь адрес почты. Например, student@example.com.','Пошта мекенжайын тексер. Мысалы, student@example.com.'):t('Проверь логин. Нужно от 3 до 40 символов без пробелов.','Логинді тексер. Бос орынсыз 3–40 таңба қажет.')
    field.focus()
    const hint=document.getElementById('loginHint')
    hint.dataset.original??=hint.textContent
    hint.textContent=err.textContent
    field.oninput=()=>{hint.textContent=hint.dataset.original;field.removeAttribute('aria-invalid');err.textContent='';field.oninput=null}
    return
   }
  }
  if((reg||edit)&&v.display.trim().length<2){err.textContent=t('Введи имя от двух символов.','Кемінде екі таңбадан тұратын ат енгізіңіз.');return}
  btn.disabled=true
  const old=btn.textContent;btn.textContent=t('Подождите…','Күтіңіз…')
  try{
   await api(mode,{login:v.login,password:v.password,name:v.display?.trim(),profile:Number(v.profile),lang:v.lang})
   await cabinet('login')
  }catch(error){err.textContent=error.message;err.scrollIntoView({block:'center'})}
  finally{btn.disabled=false;btn.textContent=old}
 }
}
async function logout(){await api('logout');student=null;pair=0;landing()}
async function cabinet(mode){
 link.hidden=langBtn.hidden=true
 document.querySelector('#status').textContent=''
 try{
  student=await api('me')
  if(student.guest)return profileForm(mode==='login'||location.search==='?login'?'login':'signup')
  document.body.dataset.page='dash'
  window.scrollTo(0,0)
  pair=student.profile;kk=student.lang==='kk';document.documentElement.lang=student.lang
  const runs=student.runs
  const list=(done,filter='all')=>runs.filter(r=>(r.score!==null)===done&&(
    filter==='all'||(filter==='exam'&&isExam(r.variant))||
    (filter==='practice'&&!isExam(r.variant))||
    (filter==='current'&&r.profile===pair&&r.lang===student.lang)
  )).map(r=>`<button class="answer" onclick="launch('open',${r.id})">${isExam(r.variant)?t('ЕНТ','ҰБТ')+' №'+serial(r.variant)+' · '+pairs[r.profile].map(i=>names()[i]).join(' + '):isShort(r.variant)?t('Мини-тест','Шағын тест')+' №'+(r.variant-40)+' · '+pairs[r.profile].map(i=>names()[i]).join(' + '):names()[1]+' №'+r.variant} · ${r.lang.toUpperCase()} · ${done?r.score+' / '+(isExam(r.variant)?140:isShort(r.variant)?5:10):t('Продолжить','Жалғастыру')}<br><small>${new Date(r.deadline-(isExam(r.variant)?240:isShort(r.variant)?10:20)*60000).toLocaleString(kk?'kk-KZ':'ru-RU')}</small></button>`).join('')
  root.innerHTML=`<article id="dash"><nav><b>${safe(student.login)}</b><button onclick="logout()">${t('Выйти','Шығу')}</button></nav>
 <h2>${safe(student.name)}</h2><p>${pairs[pair].map(i=>names()[i]).join(' + ')} · ${kk?'Қазақша':'Русский'}</p>
 <div class="figures"><div>${runs.filter(r=>r.score!==null&&isExam(r.variant)).length}<small>${t('Сдано ЕНТ','ҰБТ аяқталды')}</small></div><div>${runs.filter(r=>r.score===null).length}<small>${t('В процессе','Басталған')}</small></div><div>${Math.max(0,...runs.filter(r=>isExam(r.variant)).map(r=>r.score))} / 140<small>${t('Лучший балл','Үздік балл')}</small></div></div>
 ${runs.some(r=>r.score!==null)?`<button id="jumpHistory" aria-controls="historyHeading">${t('К результатам','Нәтижелерге өту')} ↓</button>`:''}
 <button onclick="profileForm('edit')">${t('Изменить профиль','Профильді өзгерту')}</button>
 <button onclick="landing()">${t('Главная','Басты бет')}</button>
 ${list(false)?'<h3>'+t('В процессе','Аяқталмаған')+'</h3>'+list(false):''}
 <h2>${t('Мои тесты','Тесттерім')}</h2>
 <div id="packs">${packPanel()}</div>
 <h3>${t('Короткие тренировки','Қысқа жаттығулар')}</h3>
 ${student.training.length?` <label for="v">${names()[1]} · 10 ${t('заданий','тапсырма')} · 20 мин</label><select id="v">${student.training.map(i=>`<option value="${i}">${t('Тренировка','Жаттығу')} №${i}</option>`).join('')}</select>
 <button class="go wide" onclick="launch('begin',Number(document.querySelector('#v').value))">${t('Начать тренировку','Жаттығуды бастау')} →</button>` : t('Скоро','Жақында')}
 <h2 id="historyHeading" tabindex="-1" style="scroll-margin-top:5rem">${t('История результатов','Нәтижелер тарихы')}</h2>
 ${runs.some(r=>r.score!==null)?`<label for="historyFilter">${t('Показать результаты','Нәтижелерді көрсету')}</label>
 <select id="historyFilter" aria-controls="resultsList">
 <option value="all">${t('Все попытки','Барлық талпыныс')}</option>
 <option value="current">${t('Только текущие профиль и язык','Тек қазіргі бейін мен тіл')}</option>
 <option value="exam">${t('Полные пробники','Толық сынақтар')}</option>
 <option value="practice">${t('Тренировки и мини-тесты','Жаттығулар мен шағын тесттер')}</option>
 </select><button type="button" id="clearHistoryFilter" hidden>${t('Сбросить фильтр','Сүзгіні алып тастау')}</button>`:''}
 <p id="historyCount" role="status"></p><div id="resultsList">${list(true)||t('Здесь появятся завершённые тесты.','Аяқталған тесттер осында көрсетіледі.')}</div></article>`
 const historyFilter=document.querySelector('#historyFilter')
 if(historyFilter){
  document.querySelector('#jumpHistory').onclick=()=>{
   const heading=document.querySelector('#historyHeading')
   heading.focus({preventScroll:true})
   heading.scrollIntoView({block:'start'})
  }
  const clearFilter=document.querySelector('#clearHistoryFilter')
  clearFilter.onclick=()=>{
   historyFilter.value='all'
   historyFilter.onchange()
   historyFilter.focus()
  }
  const updateCount=()=>{
   clearFilter.hidden=historyFilter.value==='all'
   const count=document.querySelectorAll('#resultsList .answer').length
   document.querySelector('#historyCount').textContent=t('Найдено результатов','Нәтижелер саны')+' · '+count
  }
  updateCount()
  historyFilter.onchange=()=>{
   document.querySelector('#resultsList').innerHTML=list(true,historyFilter.value)||t('По этому фильтру результатов пока нет.','Бұл сүзгі бойынша нәтиже әзірге жоқ.')
   updateCount()
  }
 }
 }catch(e){message(e)}
}
async function launch(action,id){
 try{
  const r=await api(action,action==='open'?{id}:{variant:id})
  if(r.score!=null)return reportCard(r)
  kk=r.lang==='kk'
  document.documentElement.lang=r.lang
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
 const done=new Set(student.runs.filter(r=>r.profile===student.profile&&r.lang===student.lang&&r.score!==null).map(r=>r.variant))
 const next=Array.from(picker.options).find(o=>!done.has(Number(o.value)))
 if(next)picker.value=next.value
 picker.focus()
 picker.scrollIntoView({block:'center'})
}

const isShort=v=>v>=41&&v<=50
const isExam=v=>v===0||v>=101
const serial=v=>v===0?1:v-100
function selectPack(size){
 if(![3,5,10].includes(size))return
 plan=size
 const panel=document.getElementById('packs')
 panel.innerHTML=packPanel()
 panel.querySelector('.tabs [aria-pressed=true]').focus({preventScroll:true})
}
function examButton(v,extra=false){
   const last=student.runs.find(r=>r.profile===pair&&r.lang===student.lang&&r.variant===v)
   const state=!last?t('Начать','Бастау'):last.score===null?(last.deadline>Date.now()?t('Вернуться к тесту','Сынаққа оралу'):t('Узнать результат','Нәтижені көру')):last.score+'/140 · '+t('Пройти снова','Қайта тапсыру')
   const action=last&&last.score===null?"launch('open',"+last.id+")":"launch('begin',"+v+")"
   return `<button class="${extra?'extra-exam':'go'} wide" onclick="${action}">${t('ЕНТ','ҰБТ')} №${serial(v)} · ${state} →</button>`

}
function packPanel(){
 const tests=student.tests
 const short=(student.short||[]).slice(0,plan)
 const selected=tests.slice(0,plan)
 const [,price,title,desc]=routes().find(r=>r[0]===plan)
 const completed=selected.filter(v=>student.runs.some(r=>r.profile===pair&&r.lang===student.lang&&r.variant===v&&r.score!==null)).length
 return `<b>${t('Полные пробники','Толық сынақтар')} · ${t('120 заданий, 140 баллов','120 тапсырма, 140 балл')}</b>
 <p>${t('Выбери размер пакета. Варианты можно проходить в любом порядке.','Пакет көлемін таңда. Нұсқаларды кез келген ретпен тапсыруға болады.')}</p>
 <div class="tabs">${[3,5,10].map(n=>`<button aria-pressed="${n===plan}" class="${n===plan?'on':''}" onclick="selectPack(${n})">${n} ${t(n===3?'теста':'тестов','тест')}</button>`).join('')}</div>
 <div class="coach"><b>${title} · ${price} ₸</b><p>${desc}</p><small>${t("Цена после запуска. Сейчас демо без оплаты.","Іске қосылғаннан кейінгі баға. Қазір төлемсіз демо.")}</small></div>
 <p role="status">${t('Полных вариантов доступно','Қолжетімді толық нұсқа')} ${selected.length} / ${plan} · ${t('Завершено','Аяқталғаны')} ${completed}</p>
 <progress aria-label="${t("Пройдено тестов","Аяқталған тесттер")}" value="${completed}" max="${plan}"></progress>
 <p>${t('На каждый вариант даётся 240 минут. После старта время идёт даже при закрытой вкладке.','Әр нұсқаға 240 минут беріледі. Бастағаннан кейін қойындыны жапсаңыз да, уақыт жүре береді.')}</p>
 ${selected.map(v=>examButton(v)).join('')}
 ${selected.length<plan?`<small>${t('В подготовке','Дайындалып жатыр')} · ${plan-selected.length}</small>`:''}
 ${tests.length>plan?`<details><summary>${t('Другие варианты','Басқа нұсқалар')}</summary>${tests.slice(plan).map(v=>examButton(v,true)).join('')}</details>`:''}
 ${short.length?`<hr style="border:0;border-top:1px solid #dad6f4;margin:20px 0">
 <b>${t('Мини-тесты по профилю','Бейіндік шағын тесттер')} · ${short.length}</b>
 <p>${t('3 задания по математической грамотности и по одному на каждый профильный предмет. 10 минут.','Математикалық сауаттылықтан 3 тапсырма және әр бейіндік пәннен 1 тапсырма. 10 минут.')}</p>
 ${short.map(v=>{
 const runs=student.runs.filter(r=>r.variant===v&&r.lang===student.lang&&r.profile===pair)
 const last=runs[0]
 return `<button class="mini-exam" onclick="launch('begin',${v})">№${v-40} · ${!last?'▶':last.score===null?t('Продолжить','Жалғастыру'):last.score+'/5 ↻'}</button>`
 }).join(' ')}`:''}`
}

async function repeatProfile(){
 const seen=new Set(student.runs.filter(r=>r.profile===student.profile&&r.lang===student.lang&&r.score!==null).map(r=>r.variant))
 const next=student.short.find(v=>!seen.has(v))??student.short[0]
 await launch('begin',next)
}

function routes(){
 return [
  [3,'2 490',t('Старт','Бастау'),t('Найди пробелы и реши задания с ошибками ещё раз.','Біліміңдегі олқылықтарды тауып, қателеріңді түзет.')],
  [5,'3 790',t('Наставник','Тәлімгер'),t('Всё из «Старта» и подсказки ИИ-учителя после сдачи.','«Бастау» мүмкіндіктері және сынақтан кейін ЖИ көмегі.')],
  [10,'6 990',t('Марафон','Марафон'),t('Все возможности наставника и длинная серия пробников. Пока готово 5 из 10.','Тәлімгер көмегі және ұзақ сынақтар сериясы. Әзірге 10 нұсқаның 5-еуі дайын.')]
 ]
}
function routeCards(){
 return `<section class="routes"><h2>${t('Выбери свой темп','Өз қарқыныңды таңда')}</h2>
 <p>${t('Цены после запуска. Сейчас демо без оплаты и привязки карты.','Іске қосылғаннан кейінгі бағалар. Қазір төлемсіз, картасыз демо.')}</p>
 <div class="cards">${routes().map(([n,price,title,desc])=>`<article><b>${title}</b><h3>${price} ₸</h3><strong>${n} ${t(n===3?'пробника':'пробников','сынақ')}</strong><p>${desc}</p><button onclick="plan=${n};enter()">${t('Открыть демо','Демоны ашу')} →</button></article>`).join('')}</div></section>`
}
function errorsPanel(run){
 if(!run.missed?.length)return ''
 const list=run.missed
 const count=list.filter(x=>x.skipped).length
 return `<div class="coach"><h3>${t('Тетрадь ошибок','Қате дәптері')}</h3>
 <p>${t('С потерей баллов','Балл жоғалтқан') } · ${list.length-count} &nbsp; ${t('Пропущено','Өткізілгені')} · ${count}</p>
 <label for="reviewFilter">${t('Что разобрать','Нені талдаймыз')}</label>
 <select id="reviewFilter"><option value="all">${t('Все задания для повторения','Қайталауға арналған барлық тапсырмалар')}</option>
 ${run.sections.filter(s=>s.earned<s.max).map(s=>`<option value="${s.subject}">${names()[s.subject]} · −${s.max-s.earned}</option>`).join('')}</select>
 <div id="reviewArea"></div></div>`
}
function bindReview(run){
 const filter=root.querySelector('#reviewFilter')
 if(!filter)return
 const area=root.querySelector('#reviewArea')
 let revision=0
 async function show(pos){
  const token=++revision
  const list=run.missed.filter(x=>filter.value==='all'||x.subject===Number(filter.value)).sort((a,b)=>Number(a.skipped)-Number(b.skipped))
  const {i,subject}=list[pos],payload={id:run.id,i}
  area.innerHTML='<p role="status">…</p>'
  try{
   const q=await api('review',payload)
   if(token!==revision)return
   const label=k=>safe(q.options[k]??'—')
   area.innerHTML=`<nav><button id="prevErr" ${pos?'':'disabled'} aria-label="${t('Назад','Артқа')}">←</button><b>${pos+1} / ${list.length}</b><button id="nextErr" ${pos+1<list.length?'':'disabled'} aria-label="${t('Дальше','Келесі')}">→</button></nav>
   <small>№${i+1} · ${names()[subject]} · ${q.earned}/${q.max}</small>
   <div lang="${questionLanguage(subject,run.lang)}">${q.context?`<details><summary>${t('Текст задания','Тапсырма мәтіні')}</summary><p>${safe(q.context)}</p></details>`:''}
   <h4>${safe(q.text)}</h4>
   ${(q.rows?.length?q.rows:['']).map((row,j)=>`<fieldset><legend>${safe(row)||t('Попробуй снова','Қайта орында')}</legend>${q.options.map((o,k)=>`<label><input type="${q.kind==='multi'?'checkbox':'radio'}" name="retry${j}" value="${k}"> ${label(k)}</label>`).join('')}</fieldset>`).join('')}</div>
   <p>${t('В тесте выбрано','Сынақтағы жауабың')} · ${q.previous.map(label).join(' / ')||'—'}</p>
   <button id="retryCheck">${t('Проверить ещё раз','Қайта тексеру')}</button>
   ${q.ai?`<button id="askHint">✦ ${t('Подсказка ИИ','ЖИ кеңесі')}</button><button id="askWhy">${t('Объяснить с ИИ','ЖИ түсіндірмесі')}</button>`:''}
   <p role="status" id="feedback"></p><small>${t('Повторение не меняет балл.','Қайталау балды өзгертпейді.')}</small>`
   const el=id=>area.querySelector('#'+id)
   el('prevErr').onclick=()=>show(pos-1)
   el('nextErr').onclick=()=>show(pos+1)
   const feedback=el('feedback')
   const ask=async mode=>{
    const choice=Array.from(area.querySelectorAll('input:checked'),a=>Number(a.value))
    if(!choice.length||q.kind==='match'&&choice.length!==2||choice.length>3){
     feedback.textContent=t('Выбери ответ для проверки.','Тексеру үшін жауап таңда.');return
    }
    const controls=area.querySelectorAll('input,#retryCheck,#askHint,#askWhy')
    controls.forEach(c=>c.disabled=true)
    feedback.textContent=mode?t('ИИ готовит разбор…','ЖИ талдап жатыр…'):'…'
    try{
     const r=await api(mode?'mentor':'retry',{...payload,choice,mode})
     feedback.textContent=mode?t('ИИ может ошибаться. ','ЖИ қателесуі мүмкін. ')+r.message:
       (r.earned===r.max?t('Верно!','Дұрыс!'):t('Попробуй ещё раз','Қайта байқап көр'))+' · '+r.earned+'/'+r.max+' '+r.explanation
    }catch{feedback.textContent=t('Не удалось получить ответ. Попробуй позже.','Жауап алынбады. Кейінірек қайтала.')}
    finally{controls.forEach(c=>c.disabled=false)}
   }
   el('retryCheck').onclick=()=>ask('')
   if(q.ai){el('askHint').onclick=()=>ask('hint');el('askWhy').onclick=()=>ask('why')}
  }catch(e){if(token===revision)area.textContent=e.message}
 }
 filter.onchange=()=>show(0)
 area.innerHTML=`<button id="openReview">${t('Разобрать задания','Тапсырмаларды талдау')} →</button>`
 area.querySelector('button').onclick=()=>show(0)
}
