import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,replenish,validAmmoView,normalizeItemConfig,ALL_ITEMS,pendingItems,placing,placeItem,availableSlots,shot,usable,checkedAction,ammoSummary,validPlacement,sparkyStrike} from '../rules-test-80.mjs';
import {createCombinedServer} from '../server.mjs';
import {randomBytes} from 'node:crypto';
test('box placement, six distinct cells, classic and chaos/custom rules',()=>{
 let seed=5;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(const cfg of [normalizeItemConfig(),normalizeItemConfig('chaos'),normalizeItemConfig('custom',['power','med','fireball','sparky','duplicate','iceSpirit','elite'])]){
  for(let stage=0;stage<5;stage++){
   const s=Object.assign(initial(stage),cfg);assert(replenish(s,rng));assert(placing(s));assert(validAmmoView(s));assert.equal(shot(s,'p','e'),null);assert.equal(usable(s,'p',0),false);
   const before=ammoSummary(s);for(const side of ['p','e']){let used=new Set;while(pendingItems(s,side).length){let free=availableSlots(s,side);assert(free.length);const slot=free.at(-1),r=placeItem(s,side,slot);assert(r);assert(!used.has(slot));used.add(slot);assert(validPlacement(s));if(cfg.allowedItems)assert(cfg.allowedItems.includes(r.id));assert.equal(placeItem(s,side,slot),null)}}
   assert(!placing(s));assert.deepEqual(ammoSummary(s),before);assert(checkedAction(s,'p','shot','e',rng));
  }
 }
 assert.equal(normalizeItemConfig('custom',['med']),null);assert.equal(normalizeItemConfig('custom',['bad']),null);assert.equal(normalizeItemConfig('chaos').allowedItems.length,ALL_ITEMS.length);
});
test('test endpoint auth, rooms and queues isolated, placement revisions and spectator events',async()=>{
 const server=await createCombinedServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const request=async(path,{body,token,test=true,auth=true}={})=>{const r=await fetch(url+(test?'/test-80':'')+path,{method:body===undefined?'GET':'POST',headers:{...(test&&auth?{'X-141-Test-Code':'2361'}:{}),...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {http:r.status,...await r.json()}};
 const join=(char,kind='public',extra={})=>request('/api/join',{body:{protocol:80,char,kind,profileKey:randomBytes(32).toString('hex'),presenceId:randomBytes(16).toString('hex'),...extra}});
 const state=token=>request('/api/state?after=0',{token});
 try{
  assert.equal((await request('/healthz',{test:false})).protocol,6);assert.equal((await request('/healthz',{auth:false})).http,403);assert.equal((await request('/healthz')).protocol,80);
  const a=await join(3,'public',{itemMode:'chaos'}),unmatched=await join(1,'public',{itemMode:'classic'});assert.notEqual(unmatched.status,'matched');
  const b=await join(4,'public',{itemMode:'chaos'});assert.equal(b.status,'matched');let p=await state(a.token);assert.equal(p.status,'matched');
  const stable=await request('/api/lobby',{test:false});assert.equal(stable.rooms.length,0);
  const lobby=await request('/api/lobby');assert.equal(lobby.rooms.length,1);const room=lobby.rooms[0].id;
  const act=(token,st,kind,extra)=>request('/api/action',{token,body:{protocol:80,kind,round:st.round,revision:st.revision,ammoRevision:st.state.ammo.revision,knownChamber:null,actionId:randomBytes(16).toString('hex'),...extra}});
  assert.equal((await act(a.token,p,'shot',{target:'e'})).http,409);
  for(const token of [a.token,b.token]){for(let i=0;i<4;i++){const st=await state(token);const slot=availableSlots(st.state,'p').at(-1);const res=await act(token,st,'place',{slot});assert.equal(res.http,200,JSON.stringify(res));assert.equal(res.events.at(-1).kind,'place');assert(validAmmoView(res.state));}}
  p=await state(a.token);assert(!placing(p.state));const watch=await request('/api/watch?room='+room+'&after=0');assert.equal(watch.events.filter(e=>e.kind==='place').length,8);assert(watch.state.queue.every(v=>v===null));
  const owner=await join(0,'create',{itemMode:'custom',allowedItems:['power','med']});assert(owner.code||owner.inviteCode,JSON.stringify(owner));
  const invite=await join(2,'invite',{code:owner.code||owner.inviteCode});assert.equal(invite.status,'matched');assert.deepEqual(invite.state.allowedItems,['med','power'].filter(x=>ALL_ITEMS.includes(x)).sort((x,y)=>ALL_ITEMS.indexOf(x)-ALL_ITEMS.indexOf(y)));assert.equal((await request('/api/lobby')).rooms.length,1);
 }finally{await new Promise(r=>server.close(r))}
});
test('chaos random matches with all item effects',()=>{
 let seed=217;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 let used=new Set;
 for(let j=0;j<320;j++){
  let s=Object.assign(initial(j%5),normalizeItemConfig('chaos'));
  for(let turn=0;turn<80&&!s.winner;turn++){
   if(!s.queue.length)replenish(s,rng);
   for(const side of ['p','e'])while(pendingItems(s,side).length)placeItem(s,side,availableSlots(s,side)[0]);
   // Spark discharge is an independent authoritative transition.
   if(s.actor[s.turn].sparkCharge===0){const tx=sparkyStrike(s);assert(tx);s=tx.state;if(s.winner)break;}
   const who=s.turn,available=s.actor[who].inv.map((_,i)=>i).filter(i=>usable(s,who,i));
   if(available.length){const i=available[Math.floor(rng()*available.length)],id=s.actor[who].inv[i],tx=checkedAction(s,who,'item',i,rng);assert(tx,'item '+id);used.add(id);s=tx.state;}
   if(!s.queue.length)continue;
   const tx=checkedAction(s,who,'shot',rng()<.4?who:who==='p'?'e':'p',rng);assert(tx);s=tx.state;assert(validAmmoView(s));
  }
 }
 assert(used.size>=ALL_ITEMS.length-2,'broad effect coverage: '+used.size);
});
