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
function message(e){const bar=document.querySelector('#status');delete bar.dataset.save;bar.textContent=e.message}
function countdown(){
 if(!sessionPaper)return
 const seconds=Math.max(0,Math.ceil((sessionPaper.end-Date.now()-sessionPaper.delta)/1000))
 const clock=document.querySelector('#left')
 clock.dateTime='PT'+seconds+'S'
 clock.textContent=(seconds<=300?'⚠ ':'')+new Date(seconds*1000).toISOString().slice(11,19)
 if(!seconds&&!finishing)submitPaper(true,true)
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
 status.dataset.save=""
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
   delete status.dataset.save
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
function subjectLinks(items,answers,demo=false){
 if(!demo&&items.length!==120)return ''
 const groups=new Map()
 items.forEach((item,i)=>{
  const key=item.subject
  if(!groups.has(key))groups.set(key,{first:i,blank:null,count:0,total:0})
  const g=groups.get(key)
  g.total++
  if(answered(answers[i]))g.count++
  else g.blank??=i
 })
 return `<div id="subjects" role="group" aria-label="${t('Перейти к предмету','Пәнге өту')}">
 ${Array.from(groups,([subject,g],j)=>`<button style="--accent:${['#bb6223','#147976','#6550ce','#2864bd','#a33e7a'][j]}" ${subject===items[demo?index:screen].subject?'aria-current="true"':''} onclick="${demo?'demoJump':'goToQuestion'}(${g.blank??g.first})"><i>${['⌛','Aa','%','∑','✦'][j]}</i><span>${names()[subject]}</span><small>${g.count} / ${g.total}</small></button>`).join('')}</div>`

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
function examRail(items,answers,count){
 const subject=items[screen].subject
 const numbers=items.map((q,i)=>q.subject!==subject?'':`<button class="${answered(answers[i])?'done':''}" aria-label="${t('Задание','Тапсырма')} ${i+1}${answered(answers[i])?t(', есть ответ',', жауап берілді'):''}" ${i===screen?'aria-current="step"':''} onclick="goToQuestion(${i})">${i+1}</button>`).join('')
 return `<div class="examRail"><div class="railTitle">${t('Ход пробника','Сынақ барысы')}<strong>${count} / ${items.length}</strong></div>
 <div class="railName">${names()[subject]}</div><div class="numbers">${numbers}</div>
 <small>${t('Цветом отмечены задания с ответом','Жауап берілген тапсырмалар түспен белгіленген')}</small>
 <button class="wide" id="railFinish" onclick="submitPaper(false)">${t('Сдать пробник','Сынақты тапсыру')} →</button>
 <div class="mentorNote">✦ ${t('ИИ-ментор','ЖИ-тәлімгер')}<small>${t('Разбор ошибок откроется после сдачи.','Қателерді талдау сынақтан кейін ашылады.')}</small></div></div>`
}
function paint(){
 const {items,answers}=sessionPaper,q=items[screen],a=answers[screen]||[]
 const options=row=>q.options.map((o,k)=>{
  const selected=row==null?a.includes(k):a[row]===k
  const locked=q.kind==='multi'&&!selected&&a.length>=3
  return `<button class="wide answer ${selected?'on':''}" aria-pressed="${selected}" ${locked?'disabled':''} onclick="mark(${k},${row})"<span class="answerValue">${rich(o,q.subject)}</span></button>`
 }).join('')
 const hint=a.length===3?t('Сними один ответ, чтобы выбрать другой.','Басқасын таңдау үшін бір жауапты алып таста.'):t('Выбери от одного до трёх ответов.','Бірден үшке дейін жауап таңда.')
 const matchHint=`<p id="matchHint" role="status">${t('Выбери по одному ответу в каждой строке.','Әр жолдан бір жауап таңда.')} · ${a.filter(k=>k>=0).length} / 2</p>`
 const text=q.kind==='match'?matchHint+q.rows.map((r,i)=>`<div role="group" aria-labelledby="row${i}"><b id="row${i}">${rich(r,q.subject)}</b>${options(i)}</div>`).join(''):(q.kind==='multi'?`<p id="multiHint" role="status">${hint} · ${a.length} / 3</p>`:'')+options(null)
 const count=Object.values(answers).filter(answered).length
 root.innerHTML='<div class="examLayout">'+subjectLinks(items,answers)+'<article id="quiz"><nav><b>'+names()[q.subject]+'</b><time id="left" role="timer" aria-label="'+t('Осталось времени','Қалған уақыт')+'"></time></nav><progress aria-label="'+t('Заданий с ответом','Жауап берілген тапсырмалар')+'" value="'+count+'" max="'+items.length+'"></progress>'+(count<items.length?'<button id="nextBlank" onclick="nextBlank()">'+t('К пропущенному заданию','Жауап берілмеген тапсырмаға өту')+' · '+(items.length-count)+'</button>':'')+'<p style="white-space:pre-wrap">'+rich(q.context||'',q.subject)+'</p><h2 tabindex="-1" style="white-space:pre-wrap;overflow-wrap:anywhere">'+rich(q.text,q.subject)+'</h2>'+text+'<nav><button onclick="goToQuestion(screen-1)" '+(!screen?'disabled':'')+'>'+t('Назад','Артқа')+'</button><button class="go" onclick="'+(screen===items.length-1?'submitPaper(false)':'goToQuestion(screen+1)')+'">'+(screen===items.length-1?t('Сдать пробник','Сынақты тапсыру'):t('Далее','Келесі'))+' →</button></nav><button class="wide" id="finishExam" onclick="submitPaper(false)">'+t('Завершить','Аяқтау')+' · '+count+' / '+items.length+'</button></article>'+examRail(items,answers,count)+'</div>'
 root.querySelector('#quiz h2').insertAdjacentHTML('beforebegin',`<div class="qLabel">${t('Задание','Тапсырма')} ${screen+1} / ${items.length}</div>`)
 root.querySelectorAll('.answer').forEach((el,i)=>el.dataset.letter='ABCDEF'[i%q.options.length])
 const current=root.querySelector(".numbers [aria-current]")
 if(current)current.parentElement.scrollLeft=current.offsetLeft-current.parentElement.offsetLeft-current.parentElement.clientWidth/2+20
 const contentLang=questionLanguage(q.subject,document.documentElement.lang)
 for(const node of root.querySelectorAll('#quiz > p:not([role]), #quiz h2, #quiz [role=group], #quiz .answer')){
  node.lang=contentLang
 }
 countdown()
}
async function submitPaper(expired=false,confirmed=false){
 if(!sessionPaper||finishing)return
 const paper=sessionPaper
 const left=paper.items.length-Object.values(paper.answers).filter(answered).length
 let box=document.querySelector('#submitBox')
 if(!box){
  box=document.createElement('dialog')
  box.id='submitBox'
  box.setAttribute('aria-labelledby','submitTitle')
  root.append(box)
  box.oncancel=e=>{if(finishing||expired)e.preventDefault()}
  box.showModal()
 }
 if(!confirmed){
  box.innerHTML=`<h2 id="submitTitle">${t('Сдать пробник?','Сынақты тапсырасыз ба?')}</h2>
   <p>${t('Отвечено','Жауап берілді')} · ${paper.items.length-left} / ${paper.items.length}</p>
   <p>${left?t('Без ответа','Жауапсыз')+' · '+left+'. ':''}${t('После сдачи изменить ответы нельзя.','Тапсырғаннан кейін жауаптарды өзгерту мүмкін емес.')}</p>
   <button class="go wide" id="confirmFinish">${t('Сдать и узнать результат','Тапсыру және нәтижені көру')}</button>
   <button class="wide" id="cancelFinish">${t('Вернуться к заданиям','Тапсырмаларға оралу')}</button>`
  box.querySelector('#cancelFinish').onclick=()=>box.remove()
  box.querySelector('#confirmFinish').onclick=()=>submitPaper(false,true)
  box.querySelector('#cancelFinish').focus()
  box.onclose=()=>box.remove()
  return
 }
 finishing=true
 ++saveRevision
 clearInterval(timer)
 box.oncancel=e=>e.preventDefault()
 box.innerHTML=`<h2 id="submitTitle" role="status">${t('Проверяем ответы…','Жауаптарды тексеріп жатырмыз…')}</h2>`
 try{
  // Finish includes the entire selection. The server ignores saves after grading.
  const result=await api('finish',{id:paper.id,answers:paper.answers})
  if(result.score==null||!result.sections)throw Error(t('Сервер не вернул результат','Сервер нәтижені қайтармады'))
  box.remove()
  document.querySelector('#status').textContent=''
  reportCard(result)
  sessionPaper=null
 }catch(e){
  if(!box.isConnected){root.append(box);box.showModal()}
  box.innerHTML=`<h2 id="submitTitle">${t('Сдача не подтверждена','Тапсыру расталмады')}</h2><p role="alert">${safe(e.message)}</p>
   <p>${t('Ответы остались в этой вкладке. Повтори отправку, не закрывая её.','Жауаптар осы қойындыда сақталды. Оны жаппай қайта жібер.')}</p>
   <button class="go wide" id="retryFinish">${t('Отправить ещё раз','Қайта жіберу')}</button>`
  box.querySelector('button').onclick=()=>{finishing=false;submitPaper(expired,true)}
  box.querySelector('button').focus()
 }
}

function reportCard(run){
 const {score,sections,lang,max}=run
 kk=lang==='kk'
 document.documentElement.lang=lang
 const weak=sections.filter(x=>x.earned<x.max).sort((a,b)=>a.earned/a.max-b.earned/b.max)
 root.innerHTML=`<article class="results">
 <div class="reportTabs"><button data-pane="summary">${t('Результат','Нәтиже')}</button>
 <button data-pane="topics">${t('Аналитика','Талдау')}</button>
 <button data-pane="study">${t('Обучение','Оқу')}</button>
 <button class="go" onclick="cabinet()">${t('Мои пробники','Сынақтарым')} →</button></div>
 <div id="summary"><div><b>${max===140?t('Результат пробника','Сынақ нәтижесі'):max===5?t('Результат мини-теста','Шағын тест нәтижесі'):t('Результат тренировки','Жаттығу нәтижесі')}</b><h1 id="resultScore" tabindex="-1">${score} / ${max}</h1>
 ${sections.map(x=>`<p>${names()[x.subject]} · ${x.earned} / ${x.max}</p><progress aria-label="${safe(names()[x.subject])}" max="${x.max}" value="${x.earned}"></progress>`).join('')}
 </div><div class="planCard"><h3>${weak.length?t('С чего начать повторение','Қайталауды неден бастау керек'):t('Максимальный балл','Ең жоғары балл')}</h3>
 ${weak.length?`<p id="studyPlan">${t('Начни с предмета, где доля набранных баллов ниже всего.','Ең аз балл пайызын жинаған пәннен баста.')} <strong>${safe(names()[weak[0].subject])}</strong> · ${Math.round(100*weak[0].earned/weak[0].max)}%. ${t('Разбери одну ошибку, запиши правило и завтра реши похожее задание без подсказок.','Бір қатені талдап, ережені жаз. Ертең ұқсас тапсырманы көмексіз орында.')}</p>`:''}
 <ol>${weak.map(x=>`<li>${names()[x.subject]} · ${t('потеряно баллов','жоғалтқан балл')} — ${x.max-x.earned}</li>`).join('')}</ol>
 </div></div>${errorsPanel(run)}${analysisPanel(run)}</article>`
 const tabs=root.querySelectorAll('[data-pane]')
 for(const tab of tabs)tab.onclick=()=>{
  for(const item of tabs){
   item.setAttribute('aria-pressed',String(item===tab))
   root.querySelector('#'+item.dataset.pane).hidden=item!==tab
  }
  const mentor=root.querySelector('.mentorCard')
  if(mentor)mentor.hidden=tab.dataset.pane!=='summary'
  window.scrollTo(0,0)
 }
 tabs[0].click()
 bindStudy()
 bindReview(run)
 window.scrollTo(0,0)
 root.querySelector('#resultScore').focus({preventScroll:true})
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
  const examScores=runs.filter(r=>r.score!==null&&isExam(r.variant)).map(r=>r.score)
  const mixedLanguages=new Set(runs.filter(r=>r.score!==null).map(r=>r.lang)).size>1
  const needsReview=r=>r.score!=null&&r.score<(isExam(r.variant)?140:isShort(r.variant)?5:10)
  const list=(done,filter='all')=>runs.filter(r=>(r.score!==null)===done&&(
    filter==='all'||(filter==='review'&&needsReview(r))||filter===r.lang||(filter==='exam'&&isExam(r.variant))||
    (filter==='practice'&&!isExam(r.variant))||
    (filter==='current'&&r.profile===pair&&r.lang===student.lang)
  )).map(r=>`<button class="answer" onclick="launch('open',${r.id})">${isExam(r.variant)?t('ЕНТ','ҰБТ')+' №'+serial(r.variant)+' · '+pairs[r.profile].map(i=>names()[i]).join(' + '):isShort(r.variant)?t('Мини-тест','Шағын тест')+' №'+(r.variant-40)+' · '+pairs[r.profile].map(i=>names()[i]).join(' + '):names()[1]+' №'+r.variant} · ${r.lang.toUpperCase()} · ${done?r.score+' / '+(isExam(r.variant)?140:isShort(r.variant)?5:10):t('Продолжить','Жалғастыру')}<br><small>${new Date(r.deadline-(isExam(r.variant)?240:isShort(r.variant)?10:20)*60000).toLocaleString(kk?'kk-KZ':'ru-RU')}</small></button>`).join('')
  root.innerHTML=`<article id="dash"><nav><b>${safe(student.login)}</b><button onclick="logout()">${t('Выйти','Шығу')}</button></nav>
 <div class="workspace"><div class="identity"><div class="monogram">${safe(student.name[0].toUpperCase())}</div><h2>${safe(student.name)}</h2><b id="membership">${student.pack?t('Пакет','Пакет')+' · '+routes().find(r=>r[0]===student.pack.size)[2]+' · '+student.pack.remaining+' / '+student.pack.size:t('Пакет не выбран','Пакет таңдалмаған')}</b><p>${pairs[pair].map(i=>names()[i]).join(' + ')} · ${kk?'Қазақша':'Русский'}</p>
 <div class="sideLinks">${[['papers','Пробники','Сынақтар','▦'],['study','Обучение','Оқу','▤'],['insights','Аналитика','Талдау','◒'],['records','История','Тарих','↺']].map(([id,ru,kz,icon])=>`<a href="#${id}"><i>${icon}</i>${t(ru,kz)}</a>`).join('')}</div>
 <button onclick="profileForm('edit')">${t('Изменить профиль','Профильді өзгерту')}</button>
 <button onclick="landing()">${t('Главная','Басты бет')}</button>
</div><div class="desk"><div class="overview"><small>YBT / ${t('Личный кабинет','Жеке кабинет')}</small><h2>${t('Моя подготовка','Менің дайындығым')}</h2>
 <div class="figures"><div>${examScores.length}<small>${t('Сдано ЕНТ','ҰБТ аяқталды')}</small></div><div>${runs.filter(r=>r.score===null).length}<small>${t('В процессе','Басталған')}</small></div><div><span id="bestScore">${examScores.length?Math.max(...examScores)+' / 140':'—'}</span><small>${t('Лучший балл ЕНТ','ҰБТ бойынша үздік балл')}</small></div></div>
 ${runs.some(r=>r.score!==null)?`<button id="jumpHistory" aria-controls="historyHeading">${t('К результатам','Нәтижелерге өту')} →</button>`:''}
</div><div class="deskCard" id="papers">
 ${list(false)?'<h3>'+t('В процессе','Аяқталмаған')+'</h3>'+list(false):''}
 <h2>${t('Мои пробники','Сынақтарым')}</h2>
 <div id="packs">${packPanel()}</div>
 </div><div class="deskCard" id="insights"><h2>${t('Аналитика' ,'Талдау')}</h2>
 ${examScores.length?`<button id="lastAnalysis" onclick="launch('open',${runs.find(r=>isExam(r.variant)&&r.score!==null).id})">${t('Разобрать последний пробник','Соңғы сынақты талдау')} →</button>`:t('Появится после первого пробника','Алғашқы сынақтан кейін шығады')}
 </div>${studyBox()}<div class="deskCard" id="records">
 <h2 id="historyHeading" tabindex="-1" style="scroll-margin-top:5rem">${t('История результатов','Нәтижелер тарихы')}</h2>
 ${runs.some(r=>r.score!==null)?`<label for="historyFilter">${t('Показать результаты','Нәтижелерді көрсету')}</label>
 <select id="historyFilter" aria-controls="resultsList">
 <option value="all">${t('Все попытки','Барлық талпыныс')}</option>
 <option value="current">${t('Только текущие профиль и язык','Тек қазіргі бейін мен тіл')}</option>
 ${mixedLanguages?'<option value="ru" lang="ru">На русском языке</option><option value="kk" lang="kk">Қазақ тілінде</option>':''}
 ${runs.some(needsReview)?`<option value="review">${t('Есть потерянные баллы','Ұпай жоғалтқан талпыныстар')}</option>`:''}
 <option value="exam">${t('Полные пробники','Толық сынақтар')}</option>
 ${runs.some(r=>r.score!==null&&!isExam(r.variant))?`<option value="practice">${t('Тренировки и мини-тесты','Жаттығулар мен шағын тесттер')}</option>`:''}
 </select><button type="button" id="clearHistoryFilter" hidden>${t('Сбросить фильтр','Сүзгіні алып тастау')}</button>`:''}
 <p id="historyCount" role="status"></p><div id="resultsList">${list(true)||t('Здесь появятся завершённые тесты.','Аяқталған тесттер осында көрсетіледі.')}</div></div></div></div></article>`
 bindStudy()
 const links=[...root.querySelectorAll('.sideLinks a')]
 function showDesk(id){
  for(const a of links){
   const active=a.hash==='#'+id
   a.setAttribute('aria-current',active?'page':'false')
   document.getElementById(a.hash.slice(1)).hidden=!active
  }
  root.querySelector('.overview').hidden=id!=='papers'
  window.scrollTo(0,0)
 }
 for(const a of links)a.onclick=e=>{e.preventDefault();showDesk(a.hash.slice(1))}
 showDesk('papers')
 const historyFilter=document.querySelector('#historyFilter')
 if(historyFilter){
  document.querySelector('#jumpHistory').onclick=()=>{
   showDesk('records')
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
  screen=r.items.findIndex((_,i)=>!answered(r.answers[i]))
  if(screen<0)screen=r.items.length-1
  finishing=false;clearInterval(timer);timer=setInterval(countdown,1000);paint()
  window.scrollTo(0,0)
 }catch(e){message(e)}
}
if(typeof window!=='undefined')window.onpopstate=()=>location.reload()

const isShort=v=>v>=41&&v<=50
const isExam=v=>v===0||v>=101
const serial=v=>v===0?1:v-100
async function choosePack(size){
 try{await api('pack',{size});await cabinet()}catch(e){message(e)}
}
function packPanel(){
 const {pack,available,runs}=student
 const active=runs.find(r=>isExam(r.variant)&&r.score===null)
 if(active)return `<p>${t("Новый пробник откроется после завершения текущего.","Жаңа сынақ ағымдағы сынақ аяқталған соң ашылады.")}</p>`
 if(pack?.remaining)return `<div class="coach"><strong role="status">${t('Осталось','Қалды')} · ${pack.remaining} / ${pack.size}</strong>
 <p>${t('120 заданий · 140 баллов · 240 минут. Таймер не останавливается при выходе. Вариант выбирается случайно, пересдачи нет.','120 тапсырма · 140 балл · 240 минут. Шыққанда уақыт тоқтамайды. Нұсқа кездейсоқ таңдалады, қайта тапсыруға болмайды.')}</p>
 ${available?'<button class="go wide" onclick="launch(\'begin\')">'+t('Начать пробник','Сынақты бастау')+' →</button>':t('Новых вариантов для профиля пока нет. Остаток сохранён.','Бұл бейінде жаңа нұсқалар жоқ. Қалдық сақталды.')}</div>`
 return `<p>${t('Выбери пакет. Сейчас без оплаты. Новых вариантов по профилю','Пакет таңдаңыз. Қазір тегін. Бейін бойынша жаңа нұсқалар')} · ${available}</p>
 <div class="bundle">${routes().map(([n,price,title])=>`<button data-size="${n}" onclick="choosePack(${n})" ${n>available?'disabled':''}><b>${title}</b><br>${n} ${t(n===3?'пробника':'пробников','сынақ')}<br><small>${n>available?t('Недостаточно вариантов','Нұсқалар жеткіліксіз'):t('Выбрать','Таңдау')}</small></button>`).join('')}</div>`
}
function studyBox(){
 return `<section class="studyBox" id="study"><h3>${t('Обучение','Оқу')}</h3>
 <form id="lookup"><label for="term">${t('Поиск по учебникам Казахстана','Қазақстан оқулықтарынан іздеу')}</label>
 <div><input id="term" type="search" maxlength="90" placeholder="${t('Тригонометрические уравнения','Тригонометриялық теңдеулер')}"><button>${t('Найти','Іздеу')}</button></div>
 <div class="bookFilters">
 <label>${t('Предмет','Пән')}<select name="subject"><option value="">${t('Все предметы','Барлық пәндер')}</option>
 ${['Алгебра','Геометрия','Математика','Физика','Информатика','Биология','География','Химия','История Казахстана','Всемирная история','Основы права','Естествознание','Қазақ тілі','Қазақ әдебиеті','Русский язык','Русская литература','English','Қазақ тілі мен әдебиеті','Русский язык и литература','Графика и проектирование','Основы предпринимательства и бизнеса'].map((v,i)=>`<option value="${v}">${kk?({8:'Қазақстан тарихы',9:'Дүниежүзі тарихы',10:'Құқық негіздері',11:'Жаратылыстану',14:'Орыс тілі',15:'Орыс әдебиеті',16:'Ағылшын тілі',18:'Орыс тілі мен әдебиеті',19:'Графика және жобалау',20:'Кәсіпкерлік және бизнес негіздері'}[i]||v):v==='English'?'Английский язык':v}</option>`).join('')}</select></label>
 <label>${t('Класс','Сынып')}<select name="grade"><option value="">${t('Все классы','Барлық сыныптар')}</option>${Array.from({length:11},(_,i)=>`<option>${i+1}</option>`).join('')}</select></label>
 <label>${t('Язык книги','Кітап тілі')}<select name="language"><option value="">${t('Все языки','Барлық тілдер')}</option><option value="kk">Қазақша</option><option value="ru">Русский</option><option value="en">English</option></select></label>
 <label>${t('Номер параграфа','Параграф нөмірі')}<input name="paragraph" placeholder="§ 7" maxlength="12" inputmode="decimal"></label>
 <button type="reset">${t('Сбросить','Тазарту')}</button></div></form>
 <small>${t('Можно искать только по фильтрам. Часть учебников ещё не размечена.','Тек сүзгілер арқылы іздеуге болады. Кейбір оқулықтар әлі белгіленбеген.')}</small>
 <div id="hits" aria-live="polite"></div></section>`
}
function bindStudy(){
 const form=root.querySelector('#lookup'),hits=root.querySelector('#hits'),input=root.querySelector('#term')
 let seq=0
 form.onreset=form.oninput=()=>{seq++;hits.replaceChildren()}
 form.onsubmit=e=>{e.preventDefault();search(0)}
 async function search(start){
  const filters=Object.fromEntries(new FormData(form))
  if(!input.value.trim()&&!Object.values(filters).some(v=>v.trim())){
   hits.textContent=t('Введи тему или выбери фильтр.','Тақырып жаз немесе сүзгіні таңда.');return
  }
  const ticket=++seq
  hits.textContent=t('Ищем…','Іздеу…')
  try{
   const data=await api('lessons',{query:input.value,...filters,start,lang:kk?'kk':'ru'})
   if(seq!==ticket)return
   if(data.offline){hits.textContent=t('Индекс учебников временно недоступен','Оқулықтар индексі уақытша қолжетімсіз');return}
   hits.innerHTML=data.hits.length?`<p>${t('Найдено разделов','Табылған бөлімдер')} · ${data.total} · ${t("Книг","Кітап саны")} ${data.bookCount} (${start+1}–${start+data.hits.length})</p>`+data.hits.map(h=>`<details><summary><small>${safe(h.title)}</small><br>${safe(h.heading)} · ${t('Читать','Оқу')} →</summary><div class="reader"></div></details>`).join(''):t('Разделов не найдено. Индекс ещё пополняется.','Бөлім табылмады. Индекс әлі толықтырылуда.')
   hits.querySelectorAll('details').forEach((d,item)=>{
    const reader=d.querySelector('.reader')
    let offset=0,busy=false
    async function read(){
     if(busy||!d.open)return
     busy=true
     const note=document.createElement('button')
     note.type='button'
     reader.append(note)
     try{
      while(d.open&&ticket===seq&&reader.isConnected&&offset<data.hits[item].length){
       note.textContent=t('Загрузка','Жүктеу')+' '+(offset+1)+' / '+data.hits[item].length
       const {image}=await api('readSection',{id:data.id,item,offset})
       const img=document.createElement('img')
       img.alt=data.hits[item].heading+' · '+(++offset)
       img.src='data:image/jpeg;base64,'+image
       img.onclick=()=>img.classList.toggle('zoom')
       note.before(img)
      }
      note.remove()
     }catch(e){note.textContent=e.message+' · '+t('Повторить','Қайталау');note.onclick=()=>{note.remove();read()}}
     finally{busy=false}
    }
    d.ontoggle=read
   })
   for(const [next,label] of [[start-25,t('← Назад','← Артқа')],[start+25,t('Далее →','Келесі →')]]){
    if(next<0||next>=data.total)continue
    const button=document.createElement('button')
    button.textContent=label
    button.onclick=()=>{search(next);form.scrollIntoView({block:'start'})}
    hits.append(button)
   }
   if(data.unresolved)hits.insertAdjacentHTML('beforeend','<p>'+t('Есть и другие совпадения. Границы этих параграфов ещё проверяются.','Басқа сәйкестіктер де бар. Бұл параграфтардың шекаралары әлі тексерілуде.')+'</p>')
  }catch(e){if(seq===ticket)hits.textContent=e.message}
 }
 for(const btn of root.querySelectorAll('[data-topic]'))btn.onclick=()=>{
  root.querySelector('[data-pane="study"]').click()
  form.reset()
  input.value=btn.dataset.topic
  input.focus();form.requestSubmit()
 }
}
function analysisPanel(run){
 return `<section id="topics" class="studyBox"><h3>${t('Аналитика по темам','Тақырыптар бойынша талдау')}</h3>
 <p>${t('Темы определены по ключевым словам. Пропуски показаны отдельно. Выбери тему для поиска.','Тақырыптар кілт сөздермен анықталды. Бос жауаптар бөлек көрсетілген. Іздеу үшін тақырыпты таңдаңыз.')}</p>
 ${(run.topics||[]).map(x=>`<button data-topic="${safe(x.label)}">${safe(names()[x.subject])} · ${safe(x.label)} · ${t('Ошибки','Қателер')} ${x.wrong} · ${t('Пропуски','Бос')} ${x.skipped} →</button>`).join('')||t('Нет отмеченных тем','Белгіленген тақырып жоқ')}</section>${studyBox()}`
}
function routes(){
 return [
  [3,'2 490',t('Старт','Бастау'),t('Найди пробелы и реши задания с ошибками ещё раз.','Біліміңдегі олқылықтарды тауып, қателеріңді түзет.')],
  [5,'3 790',t('Наставник','Тәлімгер'),t('Всё из «Старта» и подсказки ИИ-учителя после сдачи.','«Бастау» мүмкіндіктері және сынақтан кейін ЖИ көмегі.')],
  [10,'6 990',t('Марафон','Марафон'),t('Все возможности наставника и длинная серия пробников. Доступное количество для твоего профиля указано в кабинете.','Тәлімгер көмегі және ұзақ сынақтар сериясы. Бейініңе қолжетімді нұсқа саны кабинетте көрсетілген.')]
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
 return `<div class="coach mentorCard"><h3>✦ ${t('ИИ-ментор','ЖИ-тәлімгер')}</h3>
 <p>${run.ai?t('Открой задание и попроси подсказку или объяснение. Можно сразу разобрать свой ответ.','Тапсырманы ашып, кеңес немесе түсіндірме сұра. Жауабыңды бірден талдауға болады.'):t('ИИ сейчас недоступен. Можно проверить ответ повторно.','ЖИ қазір қолжетімсіз. Жауапты қайта тексеруге болады.')}</p>
 <p>${t('С потерей баллов','Балл жоғалтқан') } · ${list.length-count} &nbsp; ${t('Пропущено','Өткізілгені')} · ${count}</p>
 <label for="reviewFilter">${t('Что разобрать','Нені талдаймыз')}</label>
 <select id="reviewFilter" aria-controls="reviewArea"><option value="all">${t('Все задания для повторения','Қайталауға арналған барлық тапсырмалар')}</option>
 ${count?`<option value="skipped">${t('Пропущенные задания','Өткізіп алған тапсырмалар')} · ${count}</option>`:''}
 ${list.length>count?`<option value="attempted">${t('Ошибки в ответах','Жауаптардағы қателер')} · ${list.length-count}</option>`:''}
 ${run.sections.filter(s=>s.earned<s.max).map(s=>`<option value="${s.subject}">${names()[s.subject]} · −${s.max-s.earned}</option>`).join('')}</select>
 <div id="reviewArea"></div></div>`
}
function bindReview(run){
 const filter=root.querySelector('#reviewFilter')
 if(!filter)return
 const area=root.querySelector('#reviewArea')
 const reviewLabel=item=>`№${item.i+1} · ${names()[item.subject]}${item.skipped?' · '+t('Пропущено','Өткізілген'):''}`
 let revision=0,expandedPassage=null
 async function show(pos,focusQuestion=false){
  const passage=area.querySelector("details")
  if(passage)expandedPassage=passage.open?passage.querySelector("p").textContent:null
  const token=++revision
  const list=run.missed.filter(x=>{
   if(filter.value==='skipped')return x.skipped
   if(filter.value==='attempted')return !x.skipped
   return filter.value==='all'||x.subject===Number(filter.value)
  }).sort((a,b)=>Number(a.skipped)-Number(b.skipped))
  const {i,subject}=list[pos],payload={id:run.id,i}
  const jump=list.length>1?`<label for="reviewJump">${t('Перейти к заданию','Тапсырмаға өту')}</label>
   <select id="reviewJump">${list.map((item,index)=>`<option value="${index}" ${index===pos?'selected':''}>${reviewLabel(item)}</option>`).join('')}</select>`:''
  function bindJump(){
   const select=area.querySelector('#reviewJump')
   if(select)select.onchange=e=>show(Number(e.target.value),true)
  }
  area.innerHTML='<p role="status">…</p>'
  try{
   const q=await api('review',payload)
   if(token!==revision)return
   const label=k=>rich(q.options[k]??'—',q.subject)
   const contentLang=questionLanguage(subject,run.lang)
   const blank=`<span lang="${run.lang}">${t('Нет ответа','Жауап жоқ')}</span>`
   const original=q.kind==='match'
    ?q.rows.map((row,j)=>rich(row,q.subject)+' → '+(q.previous[j]>=0?label(q.previous[j]):blank)).join('<br>')
    :q.previous.map(label).join(' / ')||blank
   area.innerHTML=`<nav><button id="prevErr" ${pos?'':'disabled'} aria-label="${t('Назад','Артқа')}">←</button><b>${pos+1} / ${list.length}</b><button id="nextErr" ${pos+1<list.length?'':'disabled'} aria-label="${t('Дальше','Келесі')}">→</button></nav>
   ${jump}
   <small>${reviewLabel(list[pos])} · ${q.earned}/${q.max}</small>
   <div lang="${contentLang}">${q.context?`<details><summary lang="${run.lang}">${t('Текст задания','Тапсырма мәтіні')}</summary><p>${rich(q.context,q.subject)}</p></details>`:''}
   <h4 tabindex="-1">${rich(q.text,q.subject)}</h4>
   <p id="originalChoice" lang="${run.lang}">${t('В тесте выбрано','Сынақтағы жауабың')} · <span lang="${contentLang}">${original}</span></p>
   ${(q.rows?.length?q.rows:['']).map((row,j)=>`<fieldset><legend lang="${row?contentLang:run.lang}">${rich(row,q.subject)||t('Попробуй снова','Қайта орында')}</legend>${q.options.map((o,k)=>`<label><input type="${q.kind==='multi'?'checkbox':'radio'}" name="retry${j}" value="${k}"> ${label(k)}</label>`).join('')}</fieldset>`).join('')}</div>

   <button id="retryCheck">${t('Проверить ещё раз','Қайта тексеру')}</button>
   ${q.ai?`<button id="askHint">✦ ${t('Подсказка ИИ','ЖИ кеңесі')}</button><button id="askWhy">${t('Объяснить с ИИ','ЖИ түсіндірмесі')}</button>`:''}
   <p role="status" id="feedback"></p><small>${t('Повторение не меняет балл.','Қайталау балды өзгертпейді.')}</small>`
   if(q.context && q.context===expandedPassage)area.querySelector('details').open=true
   else expandedPassage=null
   const el=id=>area.querySelector('#'+id)
   bindJump()
   el('prevErr').onclick=()=>show(pos-1,true)
   el('nextErr').onclick=()=>show(pos+1,true)
   if(focusQuestion)area.querySelector("h4").focus()
   const feedback=el('feedback')
   if(q.ai){
    const actions=document.createElement('div')
    actions.className='mentorActions'
    const note=document.createElement('small')
    note.lang=run.lang
    note.textContent=t('ИИ разберёт исходный ответ. Выбери другой вариант ниже, чтобы обсудить его.','ЖИ бастапқы жауапты талдайды. Басқа жауапты талқылау үшін оны төменде таңда.')
    actions.lang=run.lang
    actions.append(el('askHint'),el('askWhy'))
    area.querySelector('fieldset').before(note,actions,feedback)
    feedback.lang=run.lang
   }
   const updateLimit=()=>{
    if(q.kind!=='multi')return
    const count=area.querySelectorAll('input:checked').length
    area.querySelectorAll('input').forEach(input=>input.disabled=!input.checked&&count>=3)
    el('retryLimit').textContent=t('Выбрано','Таңдалды')+' '+count+' / 3'
   }
   if(q.kind==='multi'){
    const limit=document.createElement('small')
    limit.id='retryLimit'
    limit.lang=run.lang
    limit.setAttribute('role','status')
    area.querySelector('legend').append(' ',limit)
    updateLimit()
   }
   const clearValidation=()=>{
    area.querySelectorAll('input[aria-invalid="true"]').forEach(input=>{
     input.removeAttribute('aria-invalid')
     input.removeAttribute('aria-describedby')
    })
   }
   // A result belongs only to the selection that was checked.
   area.querySelectorAll('input').forEach(input=>input.addEventListener('change',()=>{
    clearValidation()
    feedback.textContent=''
    updateLimit()
   }))
   const ask=async mode=>{
    clearValidation()
    if(mode)area.querySelector('.mentorActions').after(feedback)
    else el('retryCheck').after(feedback)
    const choice=Array.from(area.querySelectorAll('input:checked'),a=>Number(a.value))
    if((!choice.length&&!mode)||q.kind==='match'&&choice.length===1||choice.length>3){
     feedback.textContent=q.kind==='match'
      ?t('Выбери по одному ответу в каждой строке.','Әр жолдан бір жауап таңда.')
      :choice.length>3?t('Выбери не больше трёх ответов.','Үш жауаптан артық таңдама.')
      :t('Выбери ответ для проверки.','Тексеру үшін жауап таңда.')
     const missing=[...area.querySelectorAll('fieldset')].find(row=>!row.querySelector('input:checked'))
     const target=missing?.querySelector('input')??area.querySelector('input:checked')
     if(target){
      target.setAttribute('aria-invalid','true')
      target.setAttribute('aria-describedby','feedback')
      target.focus()
     }
     return
    }
    const controls=area.querySelectorAll('input,#retryCheck,#askHint,#askWhy')
    controls.forEach(c=>c.disabled=true)
    feedback.textContent=mode?t('ИИ готовит разбор…','ЖИ талдап жатыр…'):'…'
    try{
     const r=await api(mode?'mentor':'retry',{...payload,choice,mode})
     if(token!==revision)return
     feedback.textContent=mode?t('ИИ может ошибаться. ','ЖИ қателесуі мүмкін. ')+r.message:
       (r.earned===r.max?t('Верно!','Дұрыс!'):t('Попробуй ещё раз','Қайта байқап көр'))+' · '+r.earned+'/'+r.max+' '+r.explanation
    }catch(e){
     if(token===revision)feedback.textContent=e.message
    }finally{
     if(token===revision){
      controls.forEach(c=>c.disabled=false)
      updateLimit()
     }
    }
   }
   el('retryCheck').onclick=()=>ask('')
   if(q.ai){el('askHint').onclick=()=>ask('hint');el('askWhy').onclick=()=>ask('why')}
  }catch(e){
   if(token!==revision)return
   const message=document.createElement('p')
   message.setAttribute('role','alert')
   message.textContent='№'+(i+1)+' · '+t('Не удалось загрузить разбор.','Талдауды жүктеу мүмкін болмады.')
   const retry=document.createElement('button')
   retry.id='reloadReview'
   retry.textContent=t('Загрузить ещё раз','Қайта жүктеу')
   retry.onclick=()=>show(pos,true)
   area.replaceChildren(message,retry)
   area.insertAdjacentHTML('beforeend',jump)
   bindJump()
   retry.focus()
  }
 }
 filter.onchange=()=>show(0)
 area.innerHTML=`<button id="openReview">${run.ai?t('Открыть разбор с ИИ','ЖИ талдауын ашу'):t('Разобрать задания','Тапсырмаларды талдау')} →</button>`
 area.querySelector('button').onclick=()=>show(0,true)
}

function rich(value,subject){
 const text=String(value)
 if(subject===4){
  const formatted=text.replace(/(Python(?: 3)?\s*:)\s*(?=[a-zA-Z_]\w*\s*=)/,'$1\n').replace(/([?？])\s*(?=\w+\s*=)/,'$1\n')
  const lines=formatted.split('\n')
  const first=lines.findIndex(s=>/^\s*(?:[\w.]+\s*(?:=|\+=|\*=|-=)|(?:for|while|def|if|import|from|SELECT|print)\b|[\w.]+\()/.test(s))
  if(first<0)return safe(text)
  const code=lines.slice(first).map(line=>{
   if(!line.includes(';')||/['"]/.test(line))return line
   const indent=line.match(/^\s*/)[0]
   return line.replace(/;\s*(?=\w)/g,'\n'+indent)
  }).join('\n').replace(/\t/g,'    ').replace(/\)\?$/,')')
  return safe(lines.slice(0,first).join('\n'))+'<code class="source">'+safe(code)+'</code>'
 }
 if(![1,3,6,8].includes(subject))return safe(text)
 const atom=String.raw`(?:√?\([^()\n]{1,60}\)|√\d+|\d+(?:[.,]\d+)?[a-zA-Z]?|[a-zA-Zπ])(?:[²³⁴⁵⁶⁷⁸⁹])?`
 const ratio=new RegExp('(?<![\\p{L}\\d/])('+atom+') *\\/ *('+atom+')(?![\\p{L}\\d/])','gu')
 const chunks=safe(text).split(/(\^\([−-]?\d+\/\d+\))/g)
 return chunks.map((chunk,index)=>index%2?'<sup>'+chunk.slice(2,-1).replace(ratio,frac)+'</sup>':chunk.replace(ratio,frac).replace(/\^\{?([−-]?\d+)\}?/g,'<sup>$1</sup>')).join('')
 function frac(_,a,b){return '<math display="inline"><mfrac><mrow><mtext>'+a+'</mtext></mrow><mrow><mtext>'+b+'</mtext></mrow></mfrac></math>'}
}
