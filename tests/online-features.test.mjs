import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from '../server.mjs';
import {identify,playerName} from '../online-stats.mjs';
import {AMMO_PROTOCOL} from '../rules.mjs';
let time=Date.parse('2026-12-27T20:00:00Z'),x=42;
const tmp=mkdtempSync(join(tmpdir(),'141-stats-')),statsFile=join(tmp,'weekly.json');
const opts={rng:()=>((x=(x*1664525+1013904223)>>>0)/4294967296),clock:()=>time,statsFile,statsEnabled:true};
let srv,url,serial=0;
async function start(overrides={}){srv=createServer({...opts,...overrides});await new Promise(r=>srv.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+srv.address().port}
async function stop(){await new Promise(r=>srv.close(r))}
const profiles=Array.from({length:6},(_,i)=>({profileKey:String(i+1).repeat(64),name:'Произвольный ник '+(i+1)}));
const expected=i=>playerName(identify(profiles[i].profileKey));
async function req(path,token,body){
 const res=await fetch(url+path,{method:body===undefined?'GET':'POST',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify({protocol:AMMO_PROTOCOL,...body})});
 return {...await res.json(),http:res.status}
}
const enter=(i,char,kind='public',code)=>req('/api/join',null,{...profiles[i],char,kind,code});
const stat=(i,char=null)=>req('/api/stats',null,{...profiles[i],char});
const get=(p,round=1,after=0)=>req('/api/state?round='+round+'&after='+after,p.token);
const leave=p=>req('/api/leave',p.token,{});
async function play(a,b,round){
 for(let i=0;i<100;i++){
  const p=await get(a,round),q=await get(b,round);
  if(p.state.winner)return p.state.winner==='p'?[a,b]:[b,a];
  let actor=p.state.turn==='p'?a:b,v=p.state.turn==='p'?p:q;
  const r=await req('/api/action',actor.token,{round,kind:'shot',target:'e',revision:v.revision,ammoRevision:v.state.ammo.revision,knownChamber:v.state.actor.p.know[0]??null,actionId:'action-'+(++serial)});
  assert.equal(r.http,200);
 }
 throw Error('Match did not finish');
}
await start();
try{
 const host=await enter(0,0,'create');assert.equal(host.status,'waiting');assert.match(host.code,/^\d{6}$/);assert.equal(host.playerName,expected(0));
 const wrong=await enter(1,1,'invite',host.code==='000000'?'111111':'000000');assert.equal(wrong.http,404);
 let pub=await enter(2,2);assert.equal(pub.status,'waiting');
 const guest=await enter(1,1,'invite',host.code);assert.equal(guest.status,'matched');assert.equal(guest.playerName,expected(1));assert.equal(guest.opponentName,expected(0));assert.equal((await get(host)).opponentName,expected(1));assert.equal(guest.private,true);assert.equal(guest.state.localChar,1);assert.equal((await get(host)).state.localChar,0);assert.equal((await get(pub)).status,'waiting');
 assert.equal((await enter(3,3,'invite',host.code)).http,404);
 assert.equal((await enter(0,0)).http,409);
 assert.equal((await req('/api/rematch',host.token,{round:1,choice:'offer'})).http,409);
 const [win,lose]=await play(host,guest,1);
 let h=await stat(0),g=await stat(1);assert.equal(h.profile.chars[0].wins+h.profile.chars[0].losses,1);assert.equal(g.profile.chars[1].wins+g.profile.chars[1].losses,1);assert.equal(h.leaders.length,0);
 assert.equal((await req('/api/rematch',win.token,{round:1,choice:'offer'})).rematch.me,'offer');
 assert.equal((await get(lose)).rematch.peer,'offer');
 assert.equal((await get(win)).round,1);
 const replay=await req('/api/rematch',lose.token,{round:1,choice:'offer'});assert.equal(replay.round,2);assert.equal(replay.revision,1);assert.equal(replay.state.actor.p.hp,5);
 const restore=await get(host,1,100);assert.equal(restore.round,2);assert.equal(restore.events.length,1);assert.equal(restore.events[0].kind,'load');assert.equal(restore.state.localChar,0);
 assert.equal((await req('/api/rematch',win.token,{round:1,choice:'offer'})).http,409);
 assert.equal((await req('/api/action',win.token,{round:1,kind:'shot',target:'e',actionId:'old'})).http,409);
 await play(host,guest,2);h=await stat(0);assert.equal(h.profile.chars[0].wins+h.profile.chars[0].losses,2);assert.equal(h.leaders.length,0);
 await leave(guest);assert.equal((await get(host,2)).rematch.available,false);
 await leave(host);
 // Public match counts once, by correct chosen character; a rematch does not count in ranking.
 let pub2=await enter(3,4);assert.equal(pub2.status,'matched');assert.equal(pub2.ranked,true);
 const [pw,pl]=await play(pub,pub2,1);
 const winnerIndex=pw.token===pub.token?2:3,winnerChar=winnerIndex===2?2:4,loserIndex=winnerIndex===2?3:2,loserChar=loserIndex===2?2:4;
 let ranking=await stat(winnerIndex);assert.equal(ranking.leaders.length,1);assert.equal(ranking.leaders[0].name,expected(winnerIndex));assert.equal(ranking.leaders[0].wins,1);assert.equal(ranking.profile.chars[winnerChar].wins,1);
 assert.equal((await stat(loserIndex)).profile.chars[loserChar].losses,1);assert.equal((await stat(winnerIndex,winnerChar)).leaders.length,1);assert.equal((await stat(winnerIndex,loserChar)).leaders.length,0);
 await get(pw);await get(pl);assert.equal((await stat(winnerIndex)).leaders[0].wins,1);
 await req('/api/rematch',pw.token,{round:1,choice:'offer'});assert.equal((await req('/api/rematch',pl.token,{round:1,choice:'offer'})).ranked,false);
 await play(pub,pub2,2);assert.equal((await stat(winnerIndex)).leaders[0].wins,1);
 await leave(pub);await leave(pub2);
 const expired=await enter(4,3,'create');time+=181000;assert.equal((await enter(5,1,'invite',expired.code)).http,404);
 // Abandoned games do not count.
 const cancel=await enter(4,3,'create');const cguest=await enter(5,1,'invite',cancel.code);await leave(cancel);
 assert.equal((await get(cguest)).status,'closed');assert.equal((await stat(4)).profile.chars[3].losses,0);
 // Simulate older on-disk files that still contain freely chosen names. Reopening must
 // preserve all counters and remove every stale name, even without that player's login.
 await stop();
 const legacy=JSON.parse(readFileSync(statsFile,'utf8'));
 for(const p of Object.values(legacy.players))p.name='<OLD NICK>';
 writeFileSync(statsFile,JSON.stringify(legacy));
 await start();
 const observer=await req('/api/stats',null,{profileKey:profiles[5].profileKey});
 assert.equal(observer.http,200);assert.equal(observer.leaders[0].name,expected(winnerIndex));
 assert.equal(observer.leaders[0].wins,1);assert.equal(observer.profile.name,expected(5));
 assert.deepEqual((await stat(winnerIndex)).profile.chars,legacy.players[identify(profiles[winnerIndex].profileKey)].chars,'all win/loss counters preserved');
 assert(!readFileSync(statsFile,'utf8').includes('OLD NICK'));
 for(const forgedName of ['Игрок 1111111111','<script>test</script>',null,{},'evil\nname']){
  const res=await req('/api/stats',null,{profileKey:profiles[0].profileKey,name:forgedName});
  assert.equal(res.http,200);assert.equal(res.profile.name,expected(0));
 }
 const newJoin=await req('/api/join',null,{profileKey:profiles[5].profileKey,char:4,kind:'public'});
 assert.equal(newJoin.http,200);assert.equal(newJoin.playerName,expected(5));await leave(newJoin);
 assert.equal((await req('/api/join',null,{profileKey:'bad',char:0,name:'Игрок 1111111111'})).http,400);

 time=Date.parse('2026-12-27T21:00:00Z');assert.equal((await stat(winnerIndex)).week,'2026-12-28');assert.equal((await stat(winnerIndex)).leaders.length,0);assert.equal((await stat(winnerIndex)).profile.chars[winnerChar].wins,0);
 // The deployed default disables stats without erasing any existing snapshot or
 // changing identities. Verify real match mechanics and rematch with the stats store off.
 await stop();const beforeDisabled=readFileSync(statsFile,'utf8');
 await start({statsEnabled:false});
 const health=await req('/healthz');assert.equal(health.stats,'disabled');assert.equal(health.names,'numeric-auto');
 assert.equal((await stat(0)).error,'stats-disabled');assert.equal((await stat(0)).http,404);
 const d1=await enter(0,0),d2=await req('/api/join',null,{profileKey:profiles[1].profileKey,char:1,kind:'public',name:'Игрок 1234567890'});
 assert.equal(d1.playerName,expected(0));assert.equal(d2.playerName,expected(1));assert.equal(d2.opponentName,expected(0));assert.equal(d2.ranked,false);
 const [dw,dl]=await play(d1,d2,1);assert.equal((await req('/api/rematch',dw.token,{round:1,choice:'offer'})).http,200);
 assert.equal((await req('/api/rematch',dl.token,{round:1,choice:'offer'})).round,2);
 await leave(d1);await leave(d2);assert.equal(readFileSync(statsFile,'utf8'),beforeDisabled);
 console.log('PASS: disabled stats API, stable numeric names, public match, rematch, untouched old snapshot.');
 console.log('PASS: invite isolation/expiry, consent/rematch, round recovery/stale actions, private/public stats, ranking filters, persistence, Monday reset.');
}finally{await stop();rmSync(tmp,{recursive:true,force:true})}
