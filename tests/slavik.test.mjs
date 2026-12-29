import assert from 'node:assert/strict';
import {initial,initialOnline,replenish,slavikEligible,slavikHelp,validSlavik,ammoSummary,auditAmmo,checkedAction,COMMON,CHAR,ITEMS,HEAL_CAP,odds,validAmmoView} from '../rules.mjs';
let n=0,seed=1;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(let len=2;len<=8;len++)for(let bits=0;bits<1<<len;bits++)for(const hard of [false,true]){
 const q=Array.from({length:len},(_,i)=>(bits>>i)&1),hot=q.reduce((a,b)=>a+b,0);
 const s=initial(4,hard);s.turn='e';s.actor.e.hp=3;s.queue=q.slice();s.ammoRevision=5;s.initialCounts=[hot,len-hot];s.cycle=1;s.ammoAudit={loaded:q.slice(),events:[]};s.belief=hard?[q.slice(),Array(len).fill(1),Array(len).fill(0)]:[q.slice()];
 s.actor.p.inv=['med','med','lens','mirror','cuffs'];s.actor.e.inv=['rocket','candy','candy','helmet','beer'];
 for(const side of ['p','e']){let a=s.actor[side];a.know=q.slice();a.slots=[0,1,2,3,4];}
 const old=JSON.stringify(s),a=ammoSummary(s);assert(slavikEligible(s));
 const tx=slavikHelp(s,rng),x=tx.state;assert.equal(JSON.stringify(s),old,'atomic source state');
 assert.equal(x.slavikUsed,true);assert(!slavikEligible(x));assert.equal(slavikHelp(x),null);
 assert.deepEqual(ammoSummary(x),{...a,revision:a.revision+1});assert(auditAmmo(x));assert(validAmmoView(x));
 assert(x.actor.e.usedItem);assert(!x.actor.p.usedItem);
 for(const side of ['p','e']){
  let v=x.actor[side],o=s.actor[side];assert.deepEqual(v.slots,o.slots);assert.equal(v.hp,o.hp);assert.equal(v.inv.length,o.inv.length);assert(v.know.every(v=>v===null));
  assert(v.inv.every((id,i)=>id!==o.inv[i]&&(side==='p'?COMMON:CHAR[4].pool).includes(id)));
  assert(v.inv.filter(id=>ITEMS[id].kind==='heal').length<=HEAL_CAP);
  assert(v.inv.filter(id=>id==='rocket').length<=1);
 }
 if(hard&&hot!==0&&hot!==len)assert(x.belief.some(b=>b.every(v=>v===0))&&x.belief.some(b=>b.every(v=>v===1)),'hard mode no private count leak');
 if(!hard)assert(Math.abs(odds(x,'e')-hot/len)<1e-12);
 let y=x;while(y.queue.length&&!y.winner){
  const before=y.queue[0],tx=checkedAction(y,y.turn,y.turn==='e'?'shot':'shot',y.turn==='e'?'p':'e');
  assert.equal(tx.result.v,before);y=tx.state;assert(auditAmmo(y));
 }
 const tampered=structuredClone(x);tampered.ammoAudit.events.at(-1).order.fill(0);assert(!auditAmmo(tampered));
 n++;
}
const solo=initial(4);replenish(solo,rng);solo.turn='e';solo.actor.e.hp=3;assert(slavikEligible(solo));
for(const bad of [{stage:3},{online:true,characters:{p:4,e:3}},{winner:'p'},{turn:'p'},{queue:[1]}])assert(!slavikEligible({...solo,...bad}));
assert(!slavikEligible({...solo,actor:{...solo.actor,e:{...solo.actor.e,block:true}}}));
assert(!slavikEligible({...solo,actor:{...solo.actor,e:{...solo.actor.e,hp:4}}}));
const online=initialOnline(4,4,rng);replenish(online,rng);online.turn='e';online.actor.e.hp=1;online.actor.p.hp=3;assert(slavikEligible(online,'e'));assert(!slavikEligible(online,'p'));
const a=slavikHelp(online,rng,'e');assert(validSlavik(online,a.state,a.result,'e'));assert(a.state.actor.e.slavikUsed&&!a.state.actor.p.slavikUsed);assert(!slavikEligible(a.state,'e'));
a.state.turn='p';const b=slavikHelp(a.state,rng,'p');assert(b&&b.state.actor.e.slavikUsed&&b.state.actor.p.slavikUsed);assert(validSlavik(a.state,b.state,b.result,'p'));assert(!slavikEligible(b.state,'p'));
for(let i=0;i<5;i++){const m=initialOnline(4,i,rng);replenish(m,rng);m.turn='p';m.actor.p.hp=3;const v=slavikHelp(m,rng,'p');assert(v&&validSlavik(m,v.state,v.result,'p'));assert(v.state.actor.e.inv.every(id=>CHAR[i].pool.includes(id)));assert(auditAmmo(v.state))}

console.log('PASS: Slavik: '+n+' configurations (all remaining shell patterns for lengths 2–8, both difficulties); counts, private knowledge, inventory caps, subsequent shots and audit.');
