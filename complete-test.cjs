const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:950}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(10000)
 const shot=async name=>{if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'})}
 await p.goto('http://localhost:3001')
 await shot('front')
 await p.click('#link')
 await p.fill('[name=login]','end'+Date.now())
 await p.fill('[name=password]','testing-1245')
 await p.fill('[name=display]','Tester')
 await p.click('form .go')
 await p.click('[data-size="3"]')
 await p.locator('#packs .go').first().click()
 await p.waitForSelector('#quiz')
 assert(await p.locator('#left').evaluate(e=>e.getBoundingClientRect().top>=0))
 await shot('paper')
 await p.evaluate(()=>{
  for(let i=0;i<120;i++){
   goToQuestion(i)
   document.querySelector('#quiz .answer').click()
   document.querySelectorAll('#quiz [role=group]')[1]?.querySelectorAll('.answer')[1].click()
  }
 })
 assert.equal(await p.locator('#quiz progress').getAttribute('value'),'120')
 await p.click('#quiz nav .go')
 await p.click('#cancelFinish')
 await p.route('**/api/finish',async r=>{if(process.env.LOST_RESPONSE)await r.fetch();await r.abort()},{times:1})
 await p.click('#quiz nav .go')
 await p.click('#confirmFinish')
 await p.click('#retryFinish')
 await p.waitForSelector('#openReview')
 assert.equal(await p.evaluate(async()=> (await api('me')).runs.filter(r=>r.score!==null).length),1)
 await shot('result')
 assert.match(await p.innerText('.results'),/140/)
 await p.click('#openReview')
 await p.waitForSelector('#askWhy')
 console.log('120/120, cancel, retry and review OK')
 if(process.env.TEST_AI){
 const response=p.waitForResponse(r=>r.url().endsWith('/api/mentor'),{timeout:95000})
 await p.click('#askWhy')
 const res=await response
 assert.equal(res.status(),200)
 assert((await res.json()).message.length>10)
 console.log('Mentor OK')
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
