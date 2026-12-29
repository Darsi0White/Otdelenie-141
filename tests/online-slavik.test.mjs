import assert from 'node:assert/strict';
import {createServer} from '../server.mjs';
import {AMMO_PROTOCOL,validSlavik,other,ammoSummary} from '../rules.mjs';
let seed=23;
const server=createServer({rng:()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const req=async(path,body,token)=>{const r=await fetch(url+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify({protocol:AMMO_PROTOCOL,...body})});return {...await r.json(),http:r.status}};
try{
 const seats=await Promise.all([0,1].map(i=>req('/api/join',{char:4,profileKey:String(i+1).repeat(64),presenceId:String(i+1).repeat(32)})));
 const tokens=seats.map(x=>x.token),state=i=>req('/api/state',undefined,tokens[i]);
 let n=0,used=[false,false];
 const act=(i,b,v,actionId='action'+(++n))=>req('/api/action',{...b,revision:v.revision,ammoRevision:v.state.ammo.revision,knownChamber:v.state.actor.p.know[0]??null,actionId},tokens[i]);
 const lobby=await req('/api/lobby'),room=lobby.rooms[0].id;
 for(let j=0;j<90&&!used.every(Boolean);j++){
  const views=await Promise.all([state(0),state(1)]);const i=views[0].state.turn==='p'?0:1,k=1-i,v=views[i],a=v.state.actor.p;
  assert.equal(v.state.winner,null);
  if(!used[i]&&a.hp<=3){
   const watchBefore=await req('/api/watch?room='+room);
   const id='slavik-'+i,after=await act(i,{kind:'slavik'},v,id);assert.equal(after.http,200);assert.equal(after.events[0].kind,'slavik');assert(validSlavik(v.state,after.state,after.events[0].result,'p'));
   const peer=await state(k),ev=peer.events.find(x=>x.revision===after.revision);assert.equal(ev.actor,'e');assert(validSlavik(views[k].state,peer.state,ev.result,'e'));
   const watch=await req('/api/watch?room='+room+'&after='+watchBefore.revision);assert.equal(watch.events[0].kind,'slavik');assert(validSlavik(watchBefore.state,watch.state,watch.events[0].result,watch.events[0].actor));
   assert(watch.state.queue.every(x=>x===null));assert(watch.state.actor.p.know.every(v=>v===null));assert(watch.state.actor.e.know.every(v=>v===null));
   assert.deepEqual(Object.keys(watch.events[0].result).sort(),['ammoAfter','ammoBefore']);
   assert.equal((await act(i,{kind:'slavik'},after)).http,422);
   assert.equal((await act(i,{kind:'slavik'},v,id)).revision,after.revision);
   used[i]=true;continue;
  }
  if(a.hp>3)assert.equal((await act(i,{kind:'slavik'},v)).http,422);
  // Only damage seats that have not yet reached three hearts. Blank self
  // shots let the current low-health player pass when possible.
  const target=v.state.actor.e.hp>3?'e':a.hp>3?'p':'e';
  const after=await act(i,{kind:'shot',target},v);assert.equal(after.http,200);
 }
 assert.deepEqual(used,[true,true]);
 const a=(await state(0)).state,b=(await state(1)).state;assert(a.actor.p.slavikUsed&&a.actor.e.slavikUsed&&b.actor.p.slavikUsed&&b.actor.e.slavikUsed);
 console.log('PASS: both online Gleb players trigger their own robot at <=3 HP; independent flags, mirrored events, spectator privacy, repeated and early calls rejected.');
}finally{await new Promise(r=>server.close(r))}
