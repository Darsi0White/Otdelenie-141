import assert from 'node:assert/strict';
import {initialOnline,ammoSummary,ammoSnapshot,checkedAction,validItem,validSpark,usable,shot,item,other,sparkyStrike,sparkReady,isFrozen,AMMO_PROTOCOL} from '../rules.mjs';
import {createServer} from '../server.mjs';
function fixture(side,id,queue=[0,1,0,1,0,0,1,0]){
 const s=initialOnline(3,3,()=>.1);s.cycle=1;s.queue=queue.slice();s.ammoRevision=1;s.initialCounts=[queue.filter(Boolean).length,queue.filter(v=>!v).length];s.belief=[queue.slice()];s.turn=side;
 for(const a of ['p','e']){s.actor[a].know=queue.map(()=>null);s.actor[a].inv=a===side?[id]:['uga','king'];s.actor[a].slots=a===side?[0]:[2,4];s.actor[a].hp=s.actor[a].max=10}
 return s;
}
for(const side of ['p','e']){
 let s=fixture(side,'fireball',[0,1,0]);item(s,side,0);assert(shot(s,side,side).kept);assert.equal(shot(s,side,other(side)).loss,2);
 s=fixture(side,'elite');s.actor[side].hp=7;let t=checkedAction(s,side,'item',0);assert.equal(t.state.actor[side].hp,9);assert(!validItem(ammoSnapshot(s),{...t.state,actor:{...t.state.actor,[side]:{...t.state.actor[side],hp:10}}},t.result,side));
 s=fixture(side,'duplicate');let a=checkedAction(s,side,'item',0,()=>.99);assert.equal(a.result.changed[0],'king');assert.deepEqual(a.state.actor[side].inv,['king']);
 s=fixture(side,'iceSpirit');s.actor[other(side)].inv[1]='lens';item(s,side,0,()=>0);assert(isFrozen(s,other(side),0));shot(s,side,other(side));assert(!usable(s,other(side),0));assert(usable(s,other(side),1));shot(s,other(side),side);assert(!isFrozen(s,other(side),0));
 s=fixture(side,'sparky',[0,0,0,0,0,0,0,1]);item(s,side,0);assert.equal(s.actor[side].sparkCharge,2);assert(shot(s,side,side).kept);assert.equal(s.actor[side].sparkCharge,2);shot(s,side,other(side));shot(s,other(side),side);assert.equal(s.actor[side].sparkCharge,1);shot(s,side,other(side));shot(s,other(side),side);assert(sparkReady(s));assert.equal(shot(s,side,other(side)),null);const spark=sparkyStrike(s);assert(validSpark(s,spark.state,spark.result));assert.equal(spark.result.loss,2);assert.deepEqual(ammoSummary(s),ammoSummary(spark.state));assert.equal(spark.state.actor[side].sparkCharge,null);assert.equal(sparkyStrike(spark.state),null);
}
const server=createServer({rng:()=>.47});await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const req=async(path,body,token)=>{const r=await fetch(url+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify({protocol:AMMO_PROTOCOL,...body})});return {...await r.json(),http:r.status}};
try{
 const seats=await Promise.all([0,1].map(i=>req('/api/join',{char:3,profileKey:String(i+1).repeat(64),presenceId:String(i+1).repeat(32)})));
 const tokens=seats.map(x=>x.token),state=i=>req('/api/state',undefined,tokens[i]);const lobby=await req('/api/lobby'),room=lobby.rooms[0].id;
 let n=0,used=[false,false],struck=new Set();
 const act=(i,b,v)=>req('/api/action',{...b,revision:v.revision,ammoRevision:v.state.ammo.revision,knownChamber:v.state.actor.p.know[0]??null,actionId:'narek'+(++n)},tokens[i]);
 for(let j=0;j<20&&struck.size<2;j++){
  const views=await Promise.all([state(0),state(1)]);const i=views[0].state.turn==='p'?0:1,v=views[i];if(v.state.winner)break;
  const before=await req('/api/watch?room='+room);
  const index=v.state.actor.p.inv.indexOf('sparky');
  const b=!used[i]&&index>=0?{kind:'item',index}:{kind:'shot',target:'e'};
  const r=await act(i,b,v);assert.equal(r.http,200);if(b.kind==='item')used[i]=true;
  const watch=await req('/api/watch?room='+room+'&after='+before.revision);let prev=before.state;
  for(const ev of watch.events){if(ev.kind==='spark'){assert(validSpark(prev,ev.publicAfter,ev.result));struck.add(ev.actor);assert(ev.publicAfter.queue.every(v=>v===null));for(const k of ['p','e'])assert(ev.publicAfter.actor[k].know.every(v=>v===null))}prev=ev.publicAfter}
  for(let k=0;k<2;k++){const peer=await state(k);let old=views[k].state;for(const ev of peer.events.filter(e=>e.revision>views[k].revision)){if(ev.kind==='spark')assert(validSpark(old,ev.state,ev.result));old=ev.state}}
 }
 assert.deepEqual(used,[true,true]);assert.equal(struck.size,2);
 console.log('PASS: Fireball, Sparky third own turn, freeze, duplication, two-heart heal; two Nareks on real API, both player projections and spectator privacy.');
}finally{await new Promise(r=>server.close(r))}
