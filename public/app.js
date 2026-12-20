const root=document.querySelector('#root'),langBtn=document.querySelector('#lang')
let kk=false,pair=0,plan=3,active=false,answers=[],index=0,items=[],end
const t=(r,k)=>kk?k:r
const names=()=>t('История Казахстана|Математическая грамотность|Грамотность чтения|Математика|Информатика|География|Физика|Биология|Химия|Всемирная история|Английский язык|Основы права|Казахский язык|Казахская литература|Русский язык|Русская литература','Қазақстан тарихы|Математикалық сауаттылық|Оқу сауаттылығы|Математика|Информатика|География|Физика|Биология|Химия|Дүниежүзі тарихы|Ағылшын тілі|Құқық негіздері|Қазақ тілі|Қазақ әдебиеті|Орыс тілі|Орыс әдебиеті').split('|')
const pairs=profiles
const link=document.querySelector('#link')
langBtn.onclick=()=>{kk=!kk;home()}
function home(){
document.querySelector("#status").textContent=""
active=false
document.documentElement.lang=kk?'kk':'ru'
link.hidden=langBtn.hidden=false
langBtn.textContent=t('ҚАЗ','РУС')
link.textContent=t('Регистрация','Тіркелу')
if(typeof window!=='undefined'){
 document.body.dataset.page='home'
 document.querySelector('#aboutNav').textContent=t('О платформе','Платформа туралы')
 document.querySelector('#guideNav').textContent=t('Как сдавать','Тапсыру жолы')
 document.querySelector('#signIn').textContent=t('Войти','Кіру')
}
const sectionNames=[0,2,1,...pairs[pair]].map(i=>names()[i])
root.innerHTML=`<main class="hero"><div class="intro">
<div class="eyebrow"><i></i>${t('ПОДГОТОВКА К ЕНТ • 2026','ҰБТ-ҒА ДАЙЫНДЫҚ • 2026')}</div>
<h1>${t('Пробное ЕНТ','ҰБТ сынағы')}<br><em>${t('в своём темпе','өз қарқыныңмен')}</em></h1>
<p>${t('Выбери два профильных предмета и попробуй свои силы. После теста увидишь баллы по каждому предмету и узнаешь, что повторить.','Екі бейіндік пәнді таңдап, біліміңді тексер. Тесттен кейін әр пәннен жинаған балыңды көріп, нені қайталау керегін білесің.')}</p>
<label for="pair">${t('Профильные предметы','Бейіндік пәндер')}</label>
<select id="pair" onchange="pair=this.selectedIndex;home()">${pairs.map((p,i)=>'<option '+(pair===i?'selected':'')+'>'+p.map(s=>names()[s]).join(' + ')+'</option>').join('')}</select>
${savedDemo()?`<button class="go wide" onclick="start(true)">${t('Продолжить демо','Демоны жалғастыру')} · ${savedDemo().answers.filter(Boolean).length} / 30 →</button>`:''}
<div class="actions"><button class="go" onclick="enter()">${t('Начать подготовку','Дайындықты бастау')} &nbsp; →</button><button onclick="start()">${t('Попробовать демо','Демо тест')}</button></div>
<small>${t('Демо без регистрации · 30 заданий · 60 минут','Тіркелусіз демо · 30 тапсырма · 60 минут')}</small></div>
<div class="art"><svg viewBox="0 0 500 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g stroke="#9caefe" fill="none" opacity=".5"><circle r="270" cx="400" cy="70"/><circle r="210" cx="400" cy="70"/><circle r="150" cx="400" cy="70"/><circle r="340" cx="400" cy="70"/></g><path fill="#c4f575" d="M62 22Q64 63 102 65Q64 68 62 107Q59 68 23 65Q59 62 62 22"/><path fill="#9aafff" d="M0 350L230 520H0Z"/><path fill="#273eae" d="M0 450L500 300V520H0Z"/><path fill="#c4f575" d="M410 520L500 420V520Z"/></svg>
<div class="report"><div class="reporttop"><b>${t('Мой результат','Нәтижем')}</b><span>${t('Пример','Мысал')}</span></div>
<div class="meter"><div><strong>112</strong><small>${t('из 140','/ 140')}</small></div></div>
${sectionNames.map((s,i)=>`<div class="row"><span>${s}</span><b>${[17,9,8,41,37][i]} / ${[20,10,10,50,50][i]}</b></div><div class="track"><div style="width:${[85,90,80,82,74][i]}%"></div></div>`).join('')}
</div></div></main>
<div class="facts">${[['120','заданий','тапсырма'],['140','баллов максимум','ең жоғары балл'],['240','минут на тест','минут беріледі'],['12','комбинаций','пән жұбы']].map(([n,r,k])=>`<div><strong>${n}</strong><small>${t(r,k)}</small></div>`).join('')}</div>
<section id="about"><div class="eyebrow">YBT demo.testing</div><h2>${t('Как устроена подготовка','Дайындық қалай өтеді')}</h2>
<p>${t('Независимый тренажёр для подготовки к ЕНТ на русском и казахском языках. Задания составлены для практики по спецификациям НЦТ. Результат не влияет на поступление. Сейчас доступ бесплатный.','Қазақ және орыс тілдерінде ҰБТ-ға дайындалуға арналған тәуелсіз платформа. Жаттығулар ҰТО спецификациялары бойынша құрастырылған. Нәтиже оқуға түсуге әсер етпейді. Қазір қолжетімділік тегін.')}</p>
<div class="cards" id="guide">${[
[t('Создай профиль','Профиль аш'),t('Укажи логин или почту, выбери язык и предметы. Изменить их можно в кабинете.','Логин немесе пошта енгізіп, тіл мен пәндерді таңда. Оларды кабинетте өзгерте аласың.')],
[t('Выбери формат','Форматты таңда'),t('Попробуй демо из 30 вопросов или выбери полный пробник на 140 баллов.','30 сұрақтық демоны немесе 140 балдық толық сынақты таңда.')],
[t('Проверь результат','Нәтижеңді тексер'),t('Открой историю попыток, сравни баллы по предметам и перейди к повторению.','Тест тарихын ашып, әр пәннің балын салыстыр да, қайталауға кіріс.')]].map(([h,p],i)=>`<article><b>0${i+1}</b><h3>${h}</h3><p>${p}</p></article>`).join('')}</div></section>
${typeof routeCards==='function'?routeCards():''}
<section class="faq"><h2>${t('Частые вопросы','Жиі қойылатын сұрақтар')}</h2>
${[[t('Как распределяются баллы?','Балл қалай бөлінеді?'),t('История Казахстана — 20 баллов, грамотность чтения и математическая грамотность — по 10. Ещё по 50 дают два профильных предмета.','Қазақстан тарихы — 20 балл, оқу және математикалық сауаттылық — 10 балдан. Екі бейіндік пәннің әрқайсысы 50 балл береді.')],
[t('Можно ли вернуться к тесту?','Тестке қайта оралуға бола ма?'),t('Да. После сохранения ответов открой начатый тест в кабинете. Время продолжает идти даже при закрытой вкладке. Демо не сохраняется.','Иә. Жауаптар сақталған соң бастаған тестті кабинеттен аш. Қойындыны жапсаң да, уақыт тоқтамайды. Демо сақталмайды.')],
[t('Почему не все варианты открыты?','Неге барлық нұсқа ашық емес?'),t('Банк пополняется. В кабинете видно, сколько полных вариантов уже есть для твоего профиля и языка.','Тапсырмалар қоры толығып жатыр. Кабинетте таңдаған пәндерің мен тілің үшін дайын толық нұсқалар саны көрсетіледі.')]].map(([h,p])=>`<details><summary>${h}</summary><p>${p}</p></details>`).join('')}
</section><footer>YBT demo.testing · 2026 <a href="/start/">${t('Формат и источники','Формат пен дереккөздер')} ↗</a></footer>`
}
const demoSlot='ybt-demo-30'
let flags=[],busyDemo=false
function savedDemo(){
 try{
  const d=JSON.parse(sessionStorage.getItem(demoSlot))
  if(d?.items?.length===30&&pairs[d.pair]&&d.end>Date.now())return d
 }catch{}
}
function forgetDemo(){try{sessionStorage.removeItem(demoSlot)}catch{}}
async function start(resume=false){
 if(busyDemo||active)return
 const d=savedDemo()
 if(resume&&d){
  pair=d.pair;kk=d.kk;items=d.items;answers=d.answers;flags=d.flags;index=d.index;end=d.end
 }else{
  if(d&&typeof window!=='undefined'&&!confirm(t('Заменить незавершённое демо новой попыткой?','Аяқталмаған демоны жаңа талпыныспен ауыстырасыз ба?')))return
  busyDemo=true
  const p=pair,k=kk
  try{items=await api('demo',{profile:p,lang:k?'kk':'ru'})}catch(e){message(e);return}finally{busyDemo=false}
  if(p!==pair||k!==kk)return
  answers=[];flags=[];index=0;end=Date.now()+3600000
 }
 link.hidden=langBtn.hidden=true
 if(typeof window!=='undefined'){document.body.dataset.page='quiz';document.documentElement.lang=kk?'kk':'ru'}
 active=true;show();scrollTo(0,0)
}
function tick(){
 if(!active)return
 const left=Math.ceil((end-Date.now())/1000)
 if(left<=0)return finish()
 document.querySelector('#clock').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
}
setInterval(tick,500)
function demoJump(i){
 if(i<0||i>=items.length||!active)return
 index=i;show();scrollTo(0,0)
}
function demoSubmit(){
 const left=items.length-answers.filter(Boolean).length
 if(confirm(t('Завершить демо? Без ответа: ','Демоны аяқтайсыз ба? Жауапсыз: ')+left))finish()
}
function show(){
 const x=items[index],done=answers.filter(Boolean).length
 try{sessionStorage.setItem(demoSlot,JSON.stringify({pair,kk,items,answers,index,flags,end}))}catch{}
 root.innerHTML=`<div class="demoShell">${subjectLinks(items,answers,true)}
 <div class="examLayout"><article id="quiz">
 <nav><b>${t('Задание','Тапсырма')} ${index+1} / 30</b><time id="clock"></time></nav>
 <progress aria-label="${t('Отвечено','Жауап берілді')}" max="30" value="${done}"></progress>
 <div class="demoMeta"><span>${names()[x.subject]}</span><span>${done} / 30 ✓</span></div>
 ${x.context?'<p class="demoReading">'+safe(x.context)+'</p>':''}
 <h2>${rich(x.q,x.subject)}</h2>
 ${x.opts.map((o,i)=>`<button data-letter="${'ABCD'[i]}" class="answer wide ${answers[index]===o?'on':''}" aria-pressed="${answers[index]===o}" onclick="answers[index]=items[index].opts[${i}];show();thisFocus(${i})"><span class="answerValue">${rich(o,x.subject)}</span></button>`).join('')}
 <nav><button onclick="demoJump(index-1)" ${index?'':'disabled'}>← ${t('Назад','Артқа')}</button>
 <button class="mark" aria-pressed="${!!flags[index]}" onclick="flags[index]=!flags[index];show()">${flags[index]?t('★ Отмечено','★ Белгіленді'):t('☆ Вернуться','☆ Белгілеу')}</button>
 <button class="go" onclick="${index===29?'demoSubmit()':'demoJump(index+1)'}">${index===29?t('Итоги','Нәтиже'):t('Далее →','Келесі →')}</button></nav>
 </article><aside class="examRail"><div class="railName">${t('Карта заданий','Тапсырмалар картасы')}</div>
 <div class="numbers">${items.map((_,i)=>`<button aria-label="${i+1}${flags[i]?t(', отмечено',', белгіленді'):''}" class="${answers[i]?'done':''} ${flags[i]?'marked':''}" ${i===index?'aria-current="step"':''} onclick="demoJump(${i})">${i+1}</button>`).join('')}</div>
 <div class="demoTools"><small>${t('Без ответа','Жауапсыз')} · ${30-done} &nbsp; ★ ${flags.filter(Boolean).length}</small>
 ${done<30?`<button onclick="demoJump(items.findIndex((_,i)=>!answers[i]))">${t('К первому пропуску','Алғашқы бос сұраққа')}</button>`:''}
 <button id="railFinish" onclick="demoSubmit()">${t('Завершить демо','Демоны аяқтау')}</button>
 <button onclick="home();scrollTo(0,0)">${t('Выйти · время идёт','Шығу · уақыт жүріп жатыр')}</button></div></aside></div></div>`
 tick()
}
function thisFocus(i){root.querySelectorAll('.answer')[i]?.focus({preventScroll:true})}
async function finish(){
 if(busyDemo)return
 busyDemo=true;active=false
 let review
 root.innerHTML=`<article role="status">${t('Проверяем ответы…','Жауаптар тексерілуде…')}</article>`
 try{review=await api('demo',{profile:pair,lang:kk?'kk':'ru',answers:Object.fromEntries(items.map((x,i)=>[x.id,answers[i]??null]))})}
 catch(e){root.innerHTML=`<article>${safe(e.message)} <button onclick="finish()">${t('Повторить проверку','Қайта тексеру')}</button></article>`;return}
 finally{busyDemo=false}
 forgetDemo()
 const score=review.filter(r=>r.correct).length
 const parts=[0,2,1,...pairs[pair]].map(s=>{
  const total=items.filter(x=>x.subject===s).length
  const right=items.filter((x,i)=>x.subject===s&&review[i].correct).length
  return {s,total,right}
 })
 const weak=[...parts].sort((a,b)=>a.right/a.total-b.right/b.total)[0]
 root.innerHTML=`<article id="quiz" class="demoReport"><div class="demoStats"><div><b>${t('Результат демо','Демо нәтижесі')}</b><h1>${score} / 30</h1>
 <p>${t('Ошибок','Қате')} · ${answers.filter(Boolean).length-score} &nbsp; ${t('Пропущено','Жауапсыз')} · ${30-answers.filter(Boolean).length}</p>
 <p>${score===30?t('Все ответы верны','Барлық жауап дұрыс'):t('Начни повторение с предмета «','Қайталауды «')+names()[weak.s]+t('».','» пәнінен баста.')}</p>
 <button class="go" onclick="home()">${t('К выбору профиля','Бейінді таңдау')}</button></div>
 <div>${parts.map(({s,right,total})=>`<div class="demoMeta"><span>${names()[s]}</span><b>${right} / ${total}</b></div><progress value="${right}" max="${total}" aria-label="${names()[s]}"></progress>`).join('')}</div></div>
 <h2>${t('Разбор заданий','Тапсырмаларды талдау')}</h2>
 ${score<30?`<label><input type="checkbox" onchange="root.classList.toggle('mistakes',this.checked)"> ${t('Только ошибки и пропуски','Тек қателер мен бос жауаптар')}</label>`:''}
 ${items.map((x,i)=>`<details class="${review[i].correct?'right':'miss'}"><summary>${review[i].correct?'✓':answers[i]?'×':'–'} &nbsp; №${i+1} · ${names()[x.subject]}</summary>
 ${x.context?'<p>'+safe(x.context)+'</p>':''}${rich(x.q,x.subject)}
 <p>${t('Ваш ответ','Жауабыңыз')} — ${safe(answers[i]||t('пропущено','жауап жоқ'))}</p>
 ${review[i].correct?'':'<b>'+t('Верный ответ','Дұрыс жауап')+' — '+safe(review[i].answer)+'</b>'}
 <p>${safe(review[i].why)}</p></details>`).join('')}</article>`
 scrollTo(0,0)
}
if(typeof location==='undefined')home()
else{
 link.onclick=e=>{e.preventDefault();enter()}
 if(location.pathname.startsWith('/account')||location.pathname==='/trial.html')cabinet()
 else home()
}
