const root=document.querySelector('#root'),langBtn=document.querySelector('#lang')
let kk=false,pair=0,plan=5,active=false,answers=[],index=0,items=[],end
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
link.textContent=t('Личный кабинет','Жеке кабинет')
root.innerHTML=`<main><article><b>ЕНТ &nbsp; / &nbsp; ҰБТ</b><h1>${t('Пробное','Сынақ')} <em>${t('ЕНТ','ҰБТ')}</em></h1><p>${t('Выбери профиль, реши пять заданий и получи разбор каждого ответа.','Бағытыңды таңда, бес тапсырманы орындап, әр жауаптың түсіндірмесін оқы.')}</p>
<label for="pair">${t('Профильные предметы','Бейіндік пәндер')}</label><select id="pair" onchange="pair=this.selectedIndex;home()">${pairs.map((p,i)=>'<option '+(pair===i?'selected':'')+'>'+p.map(s=>names()[s]).join(' + ')+(i===1?' · Экономика':'')+'</option>').join('')}</select>
<button class="go wide" onclick="enter()">${t('Мои тесты · Войти или создать профиль','Тесттерім · Кіру немесе тіркелу')} →</button><button class="wide" onclick="start()">${t('Пройти демо · 5 вопросов','Демо · 5 сұрақ')} &nbsp; →</button><small>${t('Демо · 10 минут','Демо · 10 минут')}</small></article>
<aside><b>${t('ПОЛНЫЙ ФОРМАТ','ТОЛЫҚ ФОРМАТ')}</b><h2>${t('120 заданий','120 тапсырма')}</h2><span>${t('5 предметов · 4 часа · до 140 баллов','5 пән · 4 сағат · 140 балға дейін')}</span><a style="display:inline-block;margin-top:12px;text-decoration:underline;position:relative;z-index:2" href="/start/">${t("Как считают баллы?","Балл қалай есептеледі?")} ↗</a>
<svg viewBox="0 0 500 290" aria-hidden="true"><circle cx="338" cy="144" r="112" fill="#ffbf6d"/><path fill="#7563ea" d="M0 190 111 83 221 192 337 61 500 212V290H0"/><path fill="#eeeaff" d="M270 137 337 61 404 123 356 109 340 132 313 109Z"/><path fill="#4938bd" d="M0 142 186 252 289 163 372 212 500 121V290H0"/><path fill="#a79aff" d="M0 290 158 213 270 264 500 188V290"/><path stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="7 7" d="M50 269Q226 150 154 86T45 131Q61 214 244 74"/><path fill="#b6f9d4" d="M215 70 283 37 253 105 245 78Z"/></svg></aside></main>
<section class="steps"><div><b>01</b> ${t('Выбери предметы','Пәндерді таңда')}<p>${pairs[pair].map(i=>names()[i]).join(' + ')}</p></div><div><b>02</b> ${t('Пройди тест','Тест тапсыр')}<p>${t('Ответы сохраняются в кабинете','Жауаптар кабинетте сақталады')}</p></div><div><b>03</b> ${t('Изучи результат','Нәтижені талда')}<p>${t('Баллы по предметам и план повторения','Пәндер бойынша балл және қайталау жоспары')}</p></div></section><footer><small>YBT demo.testing · ${t('Независимый тренажёр','Тәуелсіз жаттықтырғыш')} · <a href="https://testcenter.kz/?page_id=15562&lang=ru">${t('Предметы ЕНТ ↗','ҰБТ пәндері ↗')}</a></small></footer>`
}
async function start(){
try{items=await api('demo',{profile:pair,lang:kk?'kk':'ru'})}catch(e){message(e);return}
link.hidden=langBtn.hidden=true
answers=[];index=0;end=Date.now()+600000;active=true;show();scrollTo(0,0)
}
function tick(){
if(!active)return
const left=Math.ceil((end-Date.now())/1000)
if(left<=0)return finish()
document.querySelector('#clock').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
}
setInterval(tick,500)
function show(){
let x=items[index]
root.innerHTML=`<article id="quiz"><nav><b>${index+1} / 5 · ${names()[x.id]}</b><time id="clock"></time></nav><progress max="5" value="${answers.filter(Boolean).length}"></progress><h2>${x.q}</h2>${x.opts.map((o,i)=>`<button class="answer wide ${answers[index]===o?'on':''}" aria-pressed="${answers[index]===o}" onclick="answers[index]=items[index].opts[${i}];show()">${'ABCD'[i]} &nbsp; ${o}</button>`).join('')}<nav><button onclick="index? (index--,show()):home()">${index?t('Назад','Артқа'):t('Выйти','Шығу')}</button><button class="go" ${answers[index]?'':'disabled'} onclick="index===4?finish():(index++,show())">${index===4?t('Итоги','Нәтиже'):t('Далее →','Келесі →')}</button></nav></article>`
tick()
}
async function finish(){
active=false
let review
try{review=await api('demo',{profile:pair,lang:kk?'kk':'ru',answers:Object.fromEntries(items.map((x,i)=>[x.id,answers[i]??null]))})}catch(e){message(e);return}
const weak=items.filter((x,i)=>!review[i].correct).map(x=>names()[x.id])
root.innerHTML=`<article id="quiz"><b>${t('Результат демо','Демо нәтижесі')}</b><h1>${items.filter((x,i)=>review[i].correct).length} / 5</h1><p>${weak.length?t('Повтори','Қайтала')+' · '+weak.join(' · '):t('Все ответы верны','Барлық жауап дұрыс')}</p>${items.map((x,i)=>`<details ${!review[i].correct?'open':''}><summary>${review[i].correct?'✓':'×'} &nbsp; ${names()[x.id]}</summary>${x.q}<p>${t('Ваш ответ','Жауабыңыз')} — ${answers[i]||t('пропущено','жауап жоқ')}</p><p>${safe(review[i].why)}</p></details>`).join('')}<button class="go wide" onclick="home()">${t('К выбору профиля','Бағытты таңдау')}</button></article>`
scrollTo(0,0)}
if(typeof location==='undefined')home()
else{
 link.onclick=e=>{e.preventDefault();enter()}
 if(location.pathname.startsWith('/account')||location.pathname==='/trial.html')cabinet()
 else home()
}
