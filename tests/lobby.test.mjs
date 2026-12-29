import assert from 'node:assert/strict';
import {createServer} from '../server.mjs';
import {AMMO_PROTOCOL,validAmmoView,usable} from '../rules.mjs';
let time=Date.now(),seed=37;
const server=createServer({clock:()=>time,rng:()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const request=async(path,body,token)=>{const r=await fetch(url+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify({protocol:AMMO_PROTOCOL,...body})});return {...await r.json(),http:r.status}};
const keys=[1,2,3,4,5].map(v=>String(v).repeat(64)),ids=[1,2,3,4,5].map(v=>String(v).repeat(32));
const enter=(i,kind='public',code)=>request('/api/join',{char:i%5,kind,code,profileKey:keys[i],presenceId:ids[i]});
try{
 const presence=await request('/api/presence',{id:ids[4],profileKey:keys[4],lobby:true});assert.equal(presence.players.length,1);assert.match(presence.players[0].name,/^Игрок \d{10}$/);
 const host=await enter(0,'create'),guest=await enter(1,'invite',host.code);
 const a=await enter(2),b=await enter(3);
 const lobby=await request('/api/lobby');assert.equal(lobby.players.length,5);assert.equal(lobby.rooms.length,1);assert.equal(lobby.rooms[0].label,b.room);assert(lobby.players.filter(p=>p.status==='playing').length===4);assert(!JSON.stringify(lobby).includes(host.code));assert(!JSON.stringify(lobby).includes(a.token));
 const room=lobby.rooms[0].id;let watch=await request('/api/watch?room='+room);assert.equal(watch.http,200);assert(validAmmoView(watch.state));assert(watch.state.actor.p.know.every(v=>v===null));assert(watch.state.actor.e.know.every(v=>v===null));assert(watch.state.queue.every(v=>v===null));assert(!('chat' in watch));assert(!JSON.stringify(watch).includes(a.token));
 assert.equal((await request('/api/watch?room='+guest.room.padEnd(16,'0'))).http,404);
 assert.equal((await request('/api/action',{kind:'shot',target:'e'})).http,401);
 let A=await request('/api/state',undefined,a.token),B=await request('/api/state',undefined,b.token);
 let owner=A.state.turn==='p'?a:b,view=owner===a?A:B;
 const item=view.state.actor.p.inv.findIndex((id,i)=>['lens','mirror','vape'].includes(id)&&usable(view.state,'p',i));
 if(item>=0){const r=await request('/api/action',{kind:'item',index:item,revision:view.revision,ammoRevision:view.state.ammo.revision,knownChamber:null,actionId:'check'},owner.token);assert.equal(r.http,200);watch=await request('/api/watch?room='+room+'&after=0');assert(watch.state.actor.p.know.every(v=>v===null)&&watch.state.actor.e.know.every(v=>v===null));assert(watch.events.every(e=>!('result' in e)&&!('state' in e)&&!('reveals' in e)));view=r}
 const r=await request('/api/action',{kind:'shot',target:'e',revision:view.revision,ammoRevision:view.state.ammo.revision,knownChamber:view.state.actor.p.know[0]??null,actionId:'shot'},owner.token);assert.equal(r.http,200);watch=await request('/api/watch?room='+room+'&after=1');assert(watch.events.some(e=>e.kind==='shot'&&[0,1].includes(e.v)));
 for(const e of watch.events){const v=e.publicAfter;assert(validAmmoView(v));assert(v.queue.every(x=>x===null));for(const side of ['p','e']){assert(v.actor[side].know.every(x=>x===null));assert(!('belief' in v.actor[side]));}assert(!('result' in e)&&!('reveals' in e));}
 const gg1=await request('/api/join',{char:4,profileKey:'6'.repeat(64),presenceId:'6'.repeat(32)}),gg2=await request('/api/join',{char:4,profileKey:'7'.repeat(64),presenceId:'7'.repeat(32)});assert.equal(gg2.http,200);
 const gg=await request('/api/state',undefined,gg1.token);assert.equal(gg.state.localChar,4);assert.equal(gg.state.stage,4);assert.equal(gg.state.actor.p.hp,5);assert.equal(gg.state.actor.e.hp,5);assert(!('slavikUsed' in gg.state));
 const ggRoom=(await request('/api/lobby')).rooms.find(r=>r.label===gg2.room);assert(ggRoom);const gw=await request('/api/watch?room='+ggRoom.id);assert(gw.players.every(p=>p.char===4));assert(gw.events.every(e=>['load','item','shot'].includes(e.kind)));
 
 time+=46_000;const stale=await request('/api/lobby');assert.equal(stale.players.length,0);assert.equal(stale.rooms.length,0);
 console.log('PASS: real presence, public live rooms, observer read-only projection, private rooms excluded, hidden knowledge and credentials never returned, expired presence removed.');
}finally{await new Promise(r=>server.close(r))}
