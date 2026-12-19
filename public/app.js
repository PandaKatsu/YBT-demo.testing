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
<div class="actions"><button class="go" onclick="enter()">${t('Начать подготовку','Дайындықты бастау')} &nbsp; →</button><button onclick="start()">${t('Попробовать демо','Демо тест')}</button></div>
<small>${t('Демо без регистрации · 5 заданий · 10 минут','Тіркелусіз демо · 5 тапсырма · 10 минут')}</small></div>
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
[t('Выбери формат','Форматты таңда'),t('Попробуй демо из пяти вопросов или выбери полный пробник на 140 баллов.','Бес сұрақтық демоны немесе 140 балдық толық сынақты таңда.')],
[t('Проверь результат','Нәтижеңді тексер'),t('Открой историю попыток, сравни баллы по предметам и перейди к повторению.','Тест тарихын ашып, әр пәннің балын салыстыр да, қайталауға кіріс.')]].map(([h,p],i)=>`<article><b>0${i+1}</b><h3>${h}</h3><p>${p}</p></article>`).join('')}</div></section>
${typeof routeCards==='function'?routeCards():''}
<section class="faq"><h2>${t('Частые вопросы','Жиі қойылатын сұрақтар')}</h2>
${[[t('Как распределяются баллы?','Балл қалай бөлінеді?'),t('История Казахстана — 20 баллов, грамотность чтения и математическая грамотность — по 10. Ещё по 50 дают два профильных предмета.','Қазақстан тарихы — 20 балл, оқу және математикалық сауаттылық — 10 балдан. Екі бейіндік пәннің әрқайсысы 50 балл береді.')],
[t('Можно ли вернуться к тесту?','Тестке қайта оралуға бола ма?'),t('Да. После сохранения ответов открой начатый тест в кабинете. Время продолжает идти даже при закрытой вкладке. Демо не сохраняется.','Иә. Жауаптар сақталған соң бастаған тестті кабинеттен аш. Қойындыны жапсаң да, уақыт тоқтамайды. Демо сақталмайды.')],
[t('Почему не все варианты открыты?','Неге барлық нұсқа ашық емес?'),t('Банк пополняется. В кабинете видно, сколько полных вариантов уже есть для твоего профиля и языка.','Тапсырмалар қоры толығып жатыр. Кабинетте таңдаған пәндерің мен тілің үшін дайын толық нұсқалар саны көрсетіледі.')]].map(([h,p])=>`<details><summary>${h}</summary><p>${p}</p></details>`).join('')}
</section><footer>YBT demo.testing · 2026 <a href="/start/">${t('Формат и источники','Формат пен дереккөздер')} ↗</a></footer>`
}
async function start(){
try{items=await api('demo',{profile:pair,lang:kk?'kk':'ru'})}catch(e){message(e);return}
link.hidden=langBtn.hidden=true; if(typeof window!=='undefined')document.body.dataset.page='quiz'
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
root.innerHTML=`<article id="quiz"><b>${t('Результат демо','Демо нәтижесі')}</b><p>${t('ИИ-ментор помогает разобрать ошибки после полного пробника в кабинете.','ЖИ тәлімгері толық сынақтан кейін жеке кабинетте қателерді талдауға көмектеседі.')}</p><h1>${items.filter((x,i)=>review[i].correct).length} / 5</h1><p>${weak.length?t('Повтори','Қайтала')+' · '+weak.join(' · '):t('Все ответы верны','Барлық жауап дұрыс')}</p>${items.map((x,i)=>`<details ${!review[i].correct?'open':''}><summary>${review[i].correct?'✓':'×'} &nbsp; ${names()[x.id]}</summary>${x.q}<p>${t('Ваш ответ','Жауабыңыз')} — ${answers[i]||t('пропущено','жауап жоқ')}</p><p>${safe(review[i].why)}</p></details>`).join('')}<button class="go wide" onclick="home()">${t('К выбору профиля','Бағытты таңдау')}</button></article>`
scrollTo(0,0)}
if(typeof location==='undefined')home()
else{
 link.onclick=e=>{e.preventDefault();enter()}
 if(location.pathname.startsWith('/account')||location.pathname==='/trial.html')cabinet()
 else home()
}
