import assert from 'node:assert/strict';
import {createServer} from '../server.mjs';
import {initial,replenish,item,shot,CHAR,ammoSnapshot,validShot,AMMO_PROTOCOL,BUILD_VERSION,validItem,validLoad} from '../rules.mjs';
let n=0;
for(let stage=0;stage<5;stage++)for(let seed=0;seed<1000;seed++){
 let x=seed+1,random=()=>((x=(x*1664525+1013904223)>>>0)/4294967296),s=initial(stage,seed%2===0);replenish(s,random);s.actor.p.inv=['lens'];s.actor.p.slots=[0];
 const r=item(s,'p',0,random);assert.equal(r.reveals[0],s.queue[0]);assert.equal(shot(s,'p',seed%2?'p':'e').v,r.reveals[0]);n++;
}
let now=Date.now();const sr=createServer({rng:()=>.13,clock:()=>now});await new Promise(r=>sr.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+sr.address().port;
const views=new Map();
async function get(path,p,body){if(path==='/api/join')body={protocol:AMMO_PROTOCOL,...body};if(path==='/api/action'){let v=views.get(p);body={protocol:AMMO_PROTOCOL,ammoRevision:v?.ammo.revision,knownChamber:v?.actor.p.know[0]??null,...body}}let res=await fetch(url+path,{method:body===undefined?'GET':'POST',headers:{...(p?{Authorization:'Bearer '+p}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});let result={statusCode:res.status,...await res.json()};if(result.state)views.set(p||result.token,result.state);return result}
try{
 assert.equal((await get('/healthz')).version,BUILD_VERSION);assert.equal((await get('/api/join',null,{char:0,protocol:1})).statusCode,426);
 const id1='a'.repeat(32),id2='b'.repeat(32),id3='c'.repeat(32);
 assert.equal((await get('/api/presence')).onlineCount,0);
 assert.equal((await get('/api/presence',null,{id:id1})).onlineCount,1);
 assert.equal((await get('/api/presence',null,{id:id1})).onlineCount,1);
 assert.equal((await get('/api/presence',null,{id:id2})).onlineCount,2);
 assert.equal((await get('/api/presence',null,{id:id3})).onlineCount,3);
 assert.equal((await get('/api/presence',null,{id:'invalid'})).statusCode,400);
 assert.equal((await get('/api/presence',null,{id:id3,leave:true})).onlineCount,2);
 now+=46_000;assert.equal((await get('/api/presence')).onlineCount,0);
 await get('/api/presence',null,{id:id1});await get('/api/presence',null,{id:id2});
 let p=await get('/api/join',null,{char:2,presenceId:id1});assert.equal(p.onlineCount,2);assert.equal(p.status,'waiting');let e=await get('/api/join',null,{char:3,presenceId:id2});assert.equal(e.status,'matched');assert.equal(e.onlineCount,2);assert.match(p.playerName,/^Игрок \d{10}$/);assert.match(e.playerName,/^Игрок \d{10}$/);assert.equal(e.opponentName,p.playerName);assert.notEqual(e.playerName,p.playerName);
 let a=await get('/api/state?after=0',p.token),b=await get('/api/state?after=0',e.token),av=a.events[0].state,bv=b.events[0].state;
 assert.equal(a.room,b.room);assert.equal(av.localChar,2);assert.equal(bv.localChar,3);assert.equal(av.stage,3);assert.equal(bv.stage,2);assert.equal(av.roomStage,bv.roomStage);assert.equal(av.actor.p.max,5);
 assert(av.actor.p.inv.every(x=>CHAR[2].pool.includes(x)));assert(bv.actor.p.inv.every(x=>CHAR[3].pool.includes(x)));assert(av.queue.every(x=>x===null));assert(bv.queue.every(x=>x===null));assert(!('belief'in av));
 let fail=await get('/api/action',e.token,{kind:'shot',target:'e',revision:1,actionId:'no'});assert.equal(fail.statusCode,409);
 // Constant RNG gives GPU at Alfredo and first move to Alfredo.
 assert.equal(av.actor.p.inv[0],'gpu');let req={kind:'item',index:0,revision:1,actionId:'scan'};
 let first=await get('/api/action',p.token,req);assert.equal(first.statusCode,200);assert(first.events[0].result.reveals.length===2);
 let remote=await get('/api/state?after=1',e.token);assert.deepEqual(remote.events[0].result.reveals,[]);assert(remote.events[0].state.actor.e.know.every(v=>v===null));assert.deepEqual(remote.events[0].result.positions,[]);assert.deepEqual(remote.events[0].result.changed,[]);assert(!remote.events[0].result.msg.includes('БОЕВОЙ'));assert.deepEqual(remote.state.actor.e.know,[...remote.state.queue]);
 let duplicate=await get('/api/action',p.token,req);assert.equal(duplicate.revision,2);
 let stale=await get('/api/action',p.token,{kind:'shot',target:'e',revision:2,ammoRevision:999,actionId:'stale'});assert.equal(stale.statusCode,409);assert.equal(stale.revision,2);assert.deepEqual(stale.state,first.state);
 let wrong=await get('/api/action',p.token,{kind:'shot',target:'e',revision:2,knownChamber:1-first.state.actor.p.know[0],actionId:'wrong'});assert.equal(wrong.statusCode,409);assert.equal(wrong.revision,2);
 let fire=await get('/api/action',p.token,{kind:'shot',target:'e',revision:2,actionId:'shot'});
 assert(validShot(ammoSnapshot(first.state),ammoSnapshot(fire.events[0].state),fire.events[0].result));assert.equal(fire.events[0].result.v,first.events[0].result.reveals[0]);assert.equal(fire.events[0].actor,'p');
 let remoteShot=await get('/api/state?after=2',e.token);assert(validShot(ammoSnapshot(remote.state),ammoSnapshot(remoteShot.events[0].state),remoteShot.events[0].result));assert.equal(remoteShot.events[0].actor,'e');assert.equal(remoteShot.events[0].result.target,'p');assert.equal(remoteShot.events[0].result.v,fire.events[0].result.v);
 let restored=await get('/api/state?after='+fire.revision,p.token);assert.equal(restored.room,a.room);assert.equal(restored.revision,fire.revision);assert.deepEqual(restored.state,fire.state);assert.deepEqual(restored.events,[]);
 let chat=await get('/api/chat',p.token,{text:'Привет!',after:restored.revision});assert.equal(chat.statusCode,200);assert.equal(chat.revision,restored.revision);assert.equal(chat.chat[0].side,'p');
 let peerChat=await get('/api/state?after='+restored.revision,e.token);assert.equal(peerChat.chat[0].side,'e');assert.equal(peerChat.chat[0].text,'Привет!');assert.equal(peerChat.revision,restored.revision);assert.equal((await get('/api/chat',p.token,{text:'спам'})).statusCode,429);assert.equal((await get('/api/chat',e.token,{text:'x'.repeat(241)})).statusCode,400);
 await get('/api/leave',p.token,{});assert.equal((await get('/api/state',e.token)).status,'closed');
 let q=await get('/api/join',null,{char:0});await get('/api/leave',q.token,{});let q2=await get('/api/join',null,{char:1});assert.equal(q2.status,'waiting');
 assert.equal((await get('/api/state','bad')).statusCode,401);
 let forbidden=await fetch(url+'/api/join',{method:'OPTIONS',headers:{Origin:'https://unrelated.example'}});assert.equal(forbidden.status,403);
 console.log('PASS:',n,'lens/shot checks; real two-client queue, character selection, private scans, turns, idempotency, disconnect, cancel, CORS.');
}finally{await new Promise(r=>sr.close(r))}
