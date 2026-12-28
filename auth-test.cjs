const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
for(const [width,login] of [[1280,'Мөлдір'+Date.now()],[375,'u'+Date.now()+'@example.org']]){
const p=await b.newPage({viewport:{width,height:890}})
p.setDefaultTimeout(12000)
p.on('pageerror',console.log)
await p.route('**/api/**',async r=>{
 const result=await r.fetch({headers:{...r.request().headers(),cookie:""}})
 const headers=result.headers()
 delete headers['set-cookie']
 await r.fulfill({status:result.status(),body:await result.body(),headers})
})
await p.goto(process.env.YBT_TEST_URL || 'http://localhost:3001/')
await p.waitForSelector('#about')
for(const anchor of ['about','guide']){
 await p.click('#'+anchor+'Nav')
 await p.waitForURL('**/#'+anchor)
 assert(await p.locator('#'+anchor).isVisible())
}
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
await p.click('#link')
await p.fill('[name=login]',login)
await p.fill('[name=password]','abcdefgh123')
await p.fill('[name=display]','Testing')
await p.fill('[name=login]',width===375?'bad@':'a'.repeat(41))
await p.click('form .go')
assert.equal(await p.locator('[name=login]').getAttribute('aria-invalid'),'true')
assert(await p.locator('[role=alert]').innerText())
await p.fill('[name=login]',login)
assert.equal(await p.locator('[name=login]').getAttribute('aria-invalid'),null)
await p.click('form .go')
await p.waitForSelector('#dash')
assert(await p.evaluate(()=>!!sessionStorage.getItem("ybt-session")))
await p.reload()
await p.waitForSelector('#dash')
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
await p.click('#dash nav button')
await p.click('#signIn')
await p.fill('[name=login]',login)
await p.fill('[name=password]','abcdefgh123')
await p.click('form .go')
await p.waitForSelector('#dash')
console.log(width,'pass')
}
}finally{await b.close()}
})()
