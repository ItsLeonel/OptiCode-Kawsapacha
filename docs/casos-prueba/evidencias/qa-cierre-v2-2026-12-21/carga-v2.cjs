'use strict'
const { performance } = require('node:perf_hooks')
const { setTimeout: sleep } = require('node:timers/promises')
const fs = require('node:fs')
const os = require('node:os')
const assert = require('node:assert/strict')
const url = new URL(process.env.KAWS_QA_URL || 'http://127.0.0.1:43271')
assert.equal(url.protocol, 'http:')
assert.equal(url.hostname, '127.0.0.1', 'Only isolated loopback is allowed')
const token = process.env.QA_LOAD_TOKEN
assert.ok(token, 'Provide a test login token for the local ranking route')
const routes = ['/api/catalog', '/api/gardens-map?limit=200', '/api/communities/ranking']
const round = x => Math.round(x*100)/100
const pct = (xs,p) => {const ok = xs.filter(x=>x.ok).map(x=>x.ms).sort((a,b)=>a-b); return ok.length ? round(ok[Math.ceil(p*ok.length)-1]) : null}
function stats(xs) {
 const errors=xs.filter(x=>!x.ok)
 return {requests:xs.length,errors:errors.length,errorPercent:xs.length?round(errors.length*100/xs.length):null,p50Ms:pct(xs,.5),p95Ms:pct(xs,.95),p99Ms:pct(xs,.99),errorTypes:errors.reduce((m,x)=>(m[x.code]=(m[x.code]||0)+1,m),{})}
}
async function request(route) {
 const started=performance.now()
 try {const r=await fetch(new URL(route,url),{redirect:'error',headers:route.includes('/ranking')?{Authorization:'Bearer '+token}:{},signal:AbortSignal.timeout(3000)})
 const j=await r.json()
 return {route,ok:r.status===200&&j.ok===true,code:r.status===200?'invalidBody':String(r.status),ms:performance.now()-started}
 } catch(e) {return {route,ok:false,code:e.name,ms:performance.now()-started}}
}
async function run() {
 const durationMs=10000
 const pre=await Promise.all(routes.map(request))
 assert.deepEqual(pre.map(x=>[x.route,x.ok]),routes.map(r=>[r,true]),'API preflight failed')
 const result={startedAt:new Date().toISOString(),commit:process.env.QA_SHA,node:process.version,os:`${os.platform()} ${os.release()} ${os.arch()}`,cpu:os.cpus()[0].model,visibleLogicalCPUs:os.availableParallelism(),base:url.origin,workload:'Read-only sequential loop (ranking with pre-authenticated QA session), 100 ms think time per request; no concurrent writes; 2s pause between phases',seed:{users:40,communitiesApproved:40,gardensApproved:120},thresholds:{p95Ms:500,errorPercent:1},phases:[]}
 for (const users of [1,10,25]){
  const started=performance.now(); const all=[]
  await Promise.all(Array.from({length:users},(_,i)=>(async()=>{
    let step=i;
    while(performance.now()-started<durationMs){
      all.push(await request(routes[step++%routes.length]));await sleep(100);
    }
  })()))
  const durationS=round((performance.now()-started)/1000);
  const total=stats(all); const byRoute=Object.fromEntries(routes.map(r=>[r,stats(all.filter(x=>x.route===r))]));
  const pass=Object.values(byRoute).every(r=>r.p95Ms!==null&&r.p95Ms<=result.thresholds.p95Ms&&r.errorPercent<=result.thresholds.errorPercent)
  result.phases.push({users,durationS,requestsPerSecond:round(all.length/durationS),total,byRoute,pass})
  await sleep(2000)
 }
 fs.writeFileSync(process.argv[2]||'carga-v2-resultados.json',JSON.stringify(result,null,2)+'\n')
 console.log(JSON.stringify(result,null,2))
 if(result.phases.some(p=>!p.pass)) process.exitCode=2
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
