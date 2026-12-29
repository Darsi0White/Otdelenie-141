import assert from 'node:assert/strict';
import {initial,replenish,checkedAction,ammoSnapshot,validItem,validShot,auditAmmo,ITEMS,usable,ammoSummary,other,aiItem,aiTarget,sparkyStrike} from '../rules.mjs';
function rng(seed){return()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)}
function fixture(q){let s=initial(0);s.queue=q.slice();s.initialCounts=[q.filter(v=>v===1).length,q.filter(v=>v===0).length];s.ammoAudit={loaded:q.slice(),events:[]};s.belief=[q.slice()];s.cycle=1;s.ammoRevision=1;for(let a of ['p','e']){s.actor[a].hp=s.actor[a].max=20;s.actor[a].know=q.map(()=>null)}return s}
let rounds=0,shots=0,items=0;
for(let bits=0;bits<64;bits++){
 let q=Array.from({length:6},(_,i)=>(bits>>i)&1);if(q.filter(Boolean).length!==4)continue;
 for(let mask=0;mask<64;mask++){
  let s=fixture(q),live=0,blank=0;
  for(let j=0;j<6;j++){
   let a=s.turn;s.actor[a].inv=['lens'];s.actor[a].slots=[0];s.actor[a].usedItem=false;s.actor[a].usedLens=false;
   let before=ammoSnapshot(s),t=checkedAction(s,a,'item',0);assert.equal(t.state.actor[a].know[0],q[j]);if(a==='p')assert.equal(t.result.reveals[0],q[j]);s=t.state;assert(auditAmmo(s));items++;
   let target=(mask>>j)&1?a:other(a),beforeShot=ammoSnapshot(s),u=checkedAction(s,a,'shot',target);assert(validShot(beforeShot,ammoSnapshot(u.state),u.result));assert.equal(u.result.v,q[j]);assert.equal(u.result.loss,q[j]);live+=u.result.v;blank+=1-u.result.v;assert.equal(u.state.queue.length,5-j);s=u.state;shots++;
  }
  assert.equal(live,4);assert.equal(blank,2);assert.equal(ammoSummary(s).total,0);rounds++;
 }
}
for(let stage=0;stage<5;stage++)for(let seed=1;seed<=250;seed++){
 let random=rng(seed),s=initial(stage,seed%2===0);replenish(s,random);
 for(let turn=0;turn<30&&!s.winner;turn++){
  const spark=sparkyStrike(s);if(spark){s=spark.state;if(s.winner)break}
  if(!s.queue.length)replenish(s,random);
  let a=s.turn,i=aiItem(s,a,random);
  if(i>=0){let t=checkedAction(s,a,'item',i,random);assert(t);s=t.state;items++}
  if(!s.queue.length)continue;
  let t=checkedAction(s,a,'shot',aiTarget(s,a,random));assert(t);s=t.state;shots++;assert(auditAmmo(s));
 }
}
for(let id of Object.keys(ITEMS))for(let side of ['p','e'])for(let q of [[0,1,1,0],[1,0,0,1]]){
 let s=fixture(q);s.turn=side;let a=s.actor[side];a.inv=[id];a.slots=[0];a.hp--;s.actor[other(side)].inv=['lens','power'];s.actor[other(side)].slots=[0,1];if(!usable(s,side,0))continue;
 const tx=checkedAction(s,side,'item',0,()=>.35);assert(tx);assert(auditAmmo(tx.state));items++;
}
let s=fixture([0,1]);s.actor.p.inv=['lens'];s.actor.p.slots=[0];let t=checkedAction(s,'p','item',0);assert(!validItem(ammoSnapshot(s),t.state,{...t.result,reveals:[1]},'p'));s=t.state;s.queue.reverse();assert.throws(()=>checkedAction(s,'p','shot','e'));assert.deepEqual(s.queue,[1,0]);
console.log('PASS:',rounds,'complete six-shell rounds,',shots,'checked shots,',items,'checked items');
