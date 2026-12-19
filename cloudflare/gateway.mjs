const routes=new Set(['demo','login','signup','me','logout','edit','begin','open','save','finish','review','retry','mentor'])
const fail=status=>Response.json({error:'Сервис недоступен'},{status,headers:{'Cache-Control':'no-store'}})
export default {
 async fetch(req,env){
  const url=new URL(req.url)
  if(!url.pathname.startsWith('/api/')){
   if(!['GET','HEAD'].includes(req.method))return fail(405)
   if(['/account','/account/','/account/index.html','/trial.html'].includes(url.pathname))url.pathname='/'
   return env.ASSETS.fetch(new Request(url,req))
  }
  if(!routes.has(url.pathname.slice(5)))return fail(404)
  if(req.method!=='POST'||req.headers.get('Origin')!==url.origin||
    req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return fail(403)
  if(!env.ORIGIN_HOST||!env.ACCESS_ID||!env.ACCESS_SECRET||!/^[a-z0-9.-]+$/i.test(env.ORIGIN_HOST)||url.hostname===env.ORIGIN_HOST)return fail(503)
  const headers=new Headers({'Content-Type':'application/json','CF-Access-Client-Id':env.ACCESS_ID,'CF-Access-Client-Secret':env.ACCESS_SECRET})
  const session=req.headers.get('X-YBT-Session')
  if(session)headers.set('X-YBT-Session',session)
  const cookie=req.headers.get('Cookie')?.match(/(?:^|; *)orleu=([a-f0-9]{64})(?:;|$)/)
  if(cookie)headers.set('Cookie','orleu='+cookie[1])
  try{
   const upstream=await fetch('https://'+env.ORIGIN_HOST+url.pathname,{method:'POST',headers,body:req.body,redirect:'manual'})
   if(!upstream.headers.get('Content-Type')?.includes('application/json'))return fail(502)
   const out=new Headers({'Cache-Control':'private, no-store','Content-Type':'application/json','X-Content-Type-Options':'nosniff'})
   const set=upstream.headers.get('Set-Cookie')
   if(set?.startsWith('orleu='))out.set('Set-Cookie',set+'; Secure')
   return new Response(upstream.body,{status:upstream.status,headers:out})
  }catch{return fail(502)}
 }
}
