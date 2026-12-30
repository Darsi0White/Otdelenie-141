import test from 'node:test';
import assert from 'node:assert/strict';
import {createStagingServer} from '../staging-server.mjs';
import {createServer} from '../server.mjs';
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
async function listen(s){await new Promise(r=>s.listen(0,'127.0.0.1',r));return 'http://127.0.0.1:'+s.address().port}
const close=s=>new Promise(r=>s.close(r));
test('staging game, API, asset streaming and isolated matchmaking',async()=>{
 const staging=createStagingServer({externalUrl:'https://staging.example.test'}),prod=createServer();
 const url=await listen(staging),other=await listen(prod);
 const get=path=>fetch(url+path);
 const post=(path,data,headers={})=>fetch(url+path,{method:'POST',headers:{'Content-Type':'application/json','Origin':'https://staging.example.test',...headers},body:JSON.stringify(data)});
 try{
  let res=await get('/');assert.equal(res.status,200);assert.match(res.headers.get('x-robots-tag'),/noindex/);assert.match(res.headers.get('content-security-policy'),/connect-src 'self'/);
  const html=await res.text();assert.match(html,/Тестовая версия/);assert.match(html,/ТЕСТОВАЯ ВЕРСИЯ/);
  const entry=html.match(/<script\s+type="module"\s+src="\.\/([^"]+)"/)[1];
  res=await get('/'+entry);assert.match(res.headers.get('content-type'),/javascript/);const js=await res.text();assert.match(js,/const ONLINE_API=location.origin;/);assert.doesNotMatch(js,/otdelenie-141-online\.onrender\.com/);assert.match(js,/TEST · 7\.5\.36/);
  const version=await (await get('/version.json')).json();assert.equal(version.environment,'staging');const health=await (await get('/healthz')).json();assert.equal(health.rulesSha256,version.rulesSha256);
  for(const path of ['/server.mjs','/staging-server.mjs','/.git/config','/tests/staging.test.mjs','/../server.mjs'])assert.equal((await get(path)).status,404);
  res=await fetch(url+'/assets/alfredo-entry.mp3',{headers:{Range:'bytes=0-31'}});assert.equal(res.status,206);assert.equal((await res.arrayBuffer()).byteLength,32);assert.match(res.headers.get('content-type'),/audio\/mpeg/);
  const profile=()=>randomBytes(32).toString('hex');
  res=await post('/api/join',{protocol:6,char:0,kind:'public',profileKey:profile()});assert.equal(res.status,200);const a=await res.json();assert.equal(a.status,'waiting');
  res=await post('/api/join',{protocol:6,char:1,kind:'public',profileKey:profile()});assert.equal(res.status,200);const b=await res.json();assert.equal(b.status,'matched');assert.equal(b.state.actor.p.hp,5);
  assert.equal((await (await get('/api/lobby')).json()).rooms.length,1);
  assert.equal((await (await fetch(other+'/api/lobby')).json()).rooms.length,0);
  assert.equal((await fetch(other+'/api/state',{headers:{Authorization:'Bearer '+b.token}})).status,401);
  assert.equal((await post('/api/presence',{id:'1'.repeat(32)},{Origin:'https://otdelenie-141.cvote3.workers.dev'})).status,403);
  for(const t of [a.token,b.token])await post('/api/leave',{}, {Authorization:'Bearer '+t});
 }finally{await Promise.all([close(staging),close(prod)])}
});
