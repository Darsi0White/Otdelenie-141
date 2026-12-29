import assert from 'node:assert/strict';
import {initial,initialOnline,other,ONLINE_HP,replenish,usable,item,shot,aiItem,aiTarget,COMMON,CHAR,ITEMS,addItem,odds,cap,HEAL_CAP,ammoSummary,ammoSnapshot,validShot,validItem,checkedAction,sparkyStrike} from '../rules.mjs';
let tests=0;function check(fn){fn();tests++}
function rng(seed){return()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)}
function fixture(a='p',inv=[],queue=[1,0,1],stage=3){let s=initial(stage);s.turn=a;s.queue=queue.slice();s.belief=[queue.slice()];for(let k of ['p','e'])s.actor[k].know=queue.map(()=>null);inv.forEach(id=>addItem(s.actor[a],id,rng(13)));return s}
check(()=>{let s=fixture('p',['lens','power','med'],[0,1]);s.actor.p.hp--;assert.equal(item(s,'p',0).reveals[0],0);assert(s.actor.p.usedLens&&!s.actor.p.usedItem);assert(usable(s,'p',0));assert(shot(s,'p','p').kept);assert(usable(s,'p',0));assert(item(s,'p',0));assert(!usable(s,'p',0));assert(shot(s,'p','e').v===1);assert.equal(s.turn,'e');assert(shot(s,'p','e')===null)});
for(const a of ['p','e'])check(()=>{let s=fixture(a,['lens','lens','token','med'],[0,1,1,0]);s.actor[a].hp--;let r=item(s,a,0);assert(r&&s.actor[a].usedLens&&!s.actor[a].usedItem);assert(!usable(s,a,0));assert(usable(s,a,1));assert(item(s,a,1));assert(s.actor[a].usedItem);assert(!usable(s,a,0));assert(!usable(s,a,1));assert.equal(shot(s,a,other(a)).v,1);assert.equal(s.turn,other(a));assert(shot(s,other(a),a));assert.equal(s.turn,a);assert(!s.actor[a].usedLens&&!s.actor[a].usedItem);assert(usable(s,a,0))});
check(()=>{let s=fixture('p',['lens','cuffs','lens','power'],[0,1,0,1]);item(s,'p',0);item(s,'p',0);assert(shot(s,'p','p').kept);assert(s.actor.e.block&&s.actor.p.usedLens&&s.actor.p.usedItem);assert(shot(s,'p','e').skipped);assert(!s.actor.p.usedLens&&!s.actor.p.usedItem);assert(usable(s,'p',0));});
check(()=>{let s=fixture('p',['med','lens'],[1,0]);s.actor.p.hp--;item(s,'p',0);assert(!usable(s,'p',0));});

check(()=>{let s=fixture('p',['power'],[0,1]);item(s,'p',0);shot(s,'p','p');assert(s.actor.p.boost);assert.equal(shot(s,'p','e').power,2);assert(!s.actor.p.boost)});
check(()=>{let s=fixture('p',['power'],[0,1]);item(s,'p',0);shot(s,'p','e');assert(!s.actor.p.boost)});
check(()=>{let s=fixture('p',['cuffs'],[1,1,1]);item(s,'p',0);assert(s.actor.e.block);assert(!usable(s,'e',0));assert.equal(shot(s,'p','e').skipped,true);assert.equal(s.turn,'p');assert(!s.actor.e.block&&!s.actor.p.usedItem)});
check(()=>{let s=fixture('p',['plate'],[1,1]);item(s,'p',0);shot(s,'p','e');s.actor.e.boost=true;let hp=s.actor.p.hp,r=shot(s,'e','p');assert.equal(r.loss,1);assert.equal(s.actor.p.hp,hp-1);assert.equal(s.actor.p.shield,0)});
check(()=>{let s=fixture('p',['med']);assert(!usable(s,'p',0));s.actor.p.hp--;item(s,'p',0);assert.equal(s.actor.p.hp,s.actor.p.max)});
check(()=>{let s=fixture('p',['mirror'],[1,0,0]);assert.deepEqual(item(s,'p',0).reveals,[0]);assert.equal(s.actor.p.know.at(-1),0)});
check(()=>{let s=fixture('p',['token'],[0]);item(s,'p',0);assert.equal(s.queue.length,0);replenish(s,rng(9));assert(s.actor.p.usedItem)});
check(()=>{let s=fixture('e',['hookah'],[1,0,1],1);assert.deepEqual(item(s,'e',0).changed,[1]);assert.deepEqual(s.queue,[1,0])});
check(()=>{let s=fixture('e',['doll'],[1,1,0],1);s.actor.p.know[0]=1;item(s,'e',0);assert.deepEqual(s.queue,[0,1,1]);assert.equal(s.actor.p.know.at(-1),1)});
check(()=>{let s=fixture('e',['vape'],[1,0,1],1);let copy=s.queue.slice();item(s,'e',0,()=>.5);assert.deepEqual(s.queue,copy);assert.equal(s.actor.e.know[1],0)});
check(()=>{let s=fixture('e',['uga'],[1,0,1],3);s.actor.e.know[0]=1;item(s,'e',0);assert.equal(s.queue[0],0);assert.equal(s.actor.e.know[0],0);assert.equal(odds(s,'e'),0)});
for(let id of ['king','leyla','chipmunk'])check(()=>{let s=fixture('e',[id],[1,0],id==='king'?3:id==='chipmunk'?0:2);addItem(s.actor.p,'lens');assert(!usable(s,'e',0));addItem(s.actor.p,'power');let r=item(s,'e',0,()=>0);assert.equal(s.actor.p.inv.length,1);assert.equal(r.changed[1],'lens');assert(!s.actor.p.block);assert.equal(s.turn,'e')});
check(()=>{for(let value of [.0,.44,.45,.79,.80,.99])for(let full of [true,false]){let s=fixture('e',['slots'],[1,0],2);if(!full)s.actor.e.hp--;let r=item(s,'e',0,()=>value);if(value<.45&&!full)assert.equal(s.actor.e.hp,s.actor.e.max);else if(value<.80)assert(['plate','mirror','token'].includes(r.changed[0]));else assert.equal(r.changed.length,0)}});
check(()=>{for(let v of [0,.9]){let s=fixture('e',['bag'],[1,0],4);let r=item(s,'e',0,()=>v);assert(['helmet','candy'].includes(r.changed[0]));assert.equal(s.actor.e.inv.length,1)}});
check(()=>{let s=initial(0);replenish(s,rng(733));assert.equal(s.actor.p.hp,5);assert.equal(s.actor.e.hp,3);assert.equal(s.actor.p.inv.length,4);assert(s.actor.e.inv.every(id=>CHAR[0].pool.includes(id)));assert.equal(new Set(s.actor.e.slots).size,4)});
check(()=>{let s=initial(2,true);replenish(s,rng(7));assert(s.belief.length>1);assert(s.belief.some(q=>q.reduce((a,b)=>a+b,0)!==s.initialCounts[0]));assert.equal(s.actor.p.max,CHAR[2].p);});
// Regression: Narek's blank cannot remove a heart. A subsequent live self-shot must.
check(()=>{let s=fixture('e',[],[0,1,0],3);s.actor.p.hp=1;let r=shot(s,'e','p');assert.equal(r.v,0);assert.equal(r.loss,0);assert.equal(s.actor.p.hp,1);assert.equal(s.turn,'p');r=shot(s,'p','p');assert.equal(r.v,1);assert.equal(r.loss,1);assert.equal(s.actor.p.hp,0);assert.equal(s.winner,'e')});
for(let stage=0;stage<5;stage++)for(let actor of ['p','e'])for(let target of ['p','e'])for(let v of [0,1])for(let hp=1;hp<=CHAR[stage][target==='p'?'p':'hp'];hp++)for(let shield of [0,1])for(let boost of [false,true])check(()=>{
 let s=fixture(actor,[],[v,1-v],stage);s.actor[target].hp=hp;s.actor[target].shield=shield;s.actor[actor].boost=boost;
 let r=shot(s,actor,target),expected=v===1?Math.min(hp,(boost?2:1)-shield):0;
 assert.equal(r.v,v);assert.equal(r.loss,expected);assert.equal(s.actor[target].hp,hp-expected);assert.equal(r.hpBefore,hp);assert.equal(r.hpAfter,hp-expected);
 assert.equal(s.actor[target].shield,v===1?0:shield);assert.equal(r.blocked,v===1?shield:0);assert.equal(r.winner,hp===expected?(target==='p'?'e':'p'):null);
});
assert.equal(ITEMS.hookah.name,'Калик');assert.equal(ITEMS.cookie.name,'Хрумка');
check(()=>{let s=fixture('e',['beer'],[1,0,1],4);let r=item(s,'e',0);assert.deepEqual(r.changed,[1]);assert.deepEqual(s.queue,[0,1]);assert.equal(s.turn,'e');assert(s.actor.e.usedItem);assert.equal(s.actor.e.hp,s.actor.e.max)});
check(()=>{let s=fixture('p',['burger','burger'],[1,0],0);s.actor.p.hp=3;assert.equal(item(s,'p',1).id,'burger');assert.equal(s.actor.p.hp,4);assert(!usable(s,'p',0));});
for(let p=0;p<5;p++)for(let e=0;e<5;e++)check(()=>{let s=initialOnline(p,e);assert.equal(s.actor.p.hp,ONLINE_HP);assert.equal(s.actor.e.max,ONLINE_HP)});
let rare=[0,0],random=rng(84343);for(let n=0;n<20000;n++){let s=initial(n%5);replenish(s,random);if(s.initialCounts[0]===1)rare[0]++;if(s.initialCounts[1]===1)rare[1]++;}assert(rare.every(x=>x>800&&x<1200),'rare shell distribution '+rare);
let wins=Array.from({length:5},()=>[0,0,0]),actions=0,loads=0,allFinish=0,distribution=[0,0,0],vape=0,rostikDraws=0,uniqueStarts=new Set();
for(let stage=0;stage<5;stage++)for(let n=0;n<1500;n++){
 const rand=rng(stage*100000+n+17),s=initial(stage,n%2===1);replenish(s,rand);uniqueStarts.add(JSON.stringify([stage,s.actor.p.inv,s.actor.p.slots,s.actor.e.inv,s.actor.e.slots]));
 assert(s.actor.p.inv.length===4&&s.actor.e.inv.length===4);assert(s.actor.p.inv.includes('med'));if(stage===4)assert(s.actor.e.inv.includes('rocket'));
 if(stage===1){vape+=s.actor.e.inv.filter(x=>x==='vape').length;rostikDraws+=4}
 let j=0;
 while(!s.winner&&j++<1000){
  const spark=sparkyStrike(s);if(spark){Object.assign(s,spark.state);actions++;if(s.winner)break}
  let a=s.turn,i=aiItem(s,a,rand),itemsUsed=0;while(i>=0&&itemsUsed<2){assert(usable(s,a,i));let r=item(s,a,i,rand);assert(r.id==='lens'?s.actor[a].usedLens:s.actor[a].usedItem);itemsUsed++;actions++;i=aiItem(s,a,rand)}assert.equal(i,-1);
  if(s.queue.length){let r=shot(s,a,aiTarget(s,a,rand),);assert(r);actions++}
  if(!s.queue.length&&!s.winner){let before={p:s.actor.p.inv.length,e:s.actor.e.inv.length};replenish(s,rand);loads++;for(let k of ['p','e']){let delta=s.actor[k].inv.length-before[k];assert(delta>=0&&delta<=2);if(before[k]<=3)distribution[delta]++}}
  assert(s.actor.p.inv.every(id=>COMMON.includes(id)));assert(s.actor.e.inv.every(id=>CHAR[stage].pool.includes(id)||(stage===3&&ITEMS[id])||(stage===2&&['plate','mirror','token'].includes(id))));
  for(let k of ['p','e']){let x=s.actor[k];assert(x.inv.length<=cap);assert(x.inv.filter(id=>ITEMS[id].kind==='heal').length<=HEAL_CAP);assert(x.inv.filter(id=>id==='rocket').length<=1);assert(x.slots.length===x.inv.length&&new Set(x.slots).size===x.slots.length);assert(x.hp>=0&&x.hp<=x.max);assert(x.shield===0||x.shield===1);assert(x.know.length===s.queue.length);for(let z=0;z<x.know.length;z++)assert(x.know[z]===null||x.know[z]===s.queue[z]);assert(s.belief.some(q=>q.join('')===s.queue.join('')))}
 }
 if(s.winner){allFinish++;wins[stage][s.winner==='p'?0:1]++}else wins[stage][2]++;
}
assert.equal(allFinish,7500);assert(actions>100000);assert(uniqueStarts.size>7400);assert(distribution[1]/(distribution[1]+distribution[2])>.47&&distribution[1]/(distribution[1]+distribution[2])<.53);assert(vape/rostikDraws>.07&&vape/rostikDraws<.13);
console.log(JSON.stringify({checks:tests,duels:allFinish,actions,loads,uniqueStarts:uniqueStarts.size,distribution,vapeRate:vape/rostikDraws,wins},null,2));

// Exhaust every queue of 1–8 shells, both targets/actors, every queue-altering item.
let ammoCases=0;
for(let length=1;length<=8;length++)for(let mask=0;mask<2**length;mask++){
 const q=Array.from({length},(_,i)=>(mask>>i)&1);
 for(const a of ['p','e'])for(const id of ['lens','mirror','gpu','vape','doll','uga','token','beer','hookah',null]){
  const s=fixture(a,id?[id]:[],q,3);let expected=q.slice();
  if(id&&usable(s,a,0)){const r=item(s,a,0,()=>.5);if(id==='lens')assert.equal(s.actor[a].know[0],q[0]);if(id==='mirror')assert.equal(s.actor[a].know.at(-1),q.at(-1));if(id==='gpu')assert.deepEqual(s.actor[a].know.slice(0,2),q.slice(0,2));if(id==='vape')assert.equal(s.actor[a].know[Math.floor(q.length*.5)],q[Math.floor(q.length*.5)]);if(id==='uga')expected[0]^=1;if(id==='doll')[expected[0],expected[length-1]]=[expected[length-1],expected[0]];if(id==='token'||id==='beer')assert.equal(r.changed[0],expected.shift());if(id==='hookah')assert.equal(r.changed[0],expected.pop());}
  assert.deepEqual(s.queue,expected);assert.equal(ammoSummary(s).hot,expected.filter(v=>v===1).length);
  for(const k of ['p','e'])assert(s.actor[k].know.every((v,i)=>v===null||v===expected[i]));
  for(const target of ['p','e'])for(const shield of [0,1]){const x=structuredClone(s);x.actor[target].shield=shield;const before=ammoSnapshot(x),r=shot(x,a,target);if(!expected.length){assert.equal(r,null);continue}assert.equal(r.v,expected[0]);assert(validShot(before,ammoSnapshot(x),r));assert(!validShot(before,ammoSnapshot(x),{...r,v:r.v^1}));assert.deepEqual(x.queue,expected.slice(1));ammoCases++}
 }
}
console.log('Exhaustive chamber/inspection/item/shot checks:',ammoCases);

for(const a of ['p','e'])for(const target of ['p','e'])for(const live of [0,1])check(()=>{let s=fixture(a,['rocket'],[live,1-live],4);item(s,a,0);assert.equal(s.actor[a].boostId,'rocket');let before=ammoSnapshot(s),r=shot(s,a,target);assert.equal(r.boostId,'rocket');assert.equal(r.loss,live?2:0);assert(validShot(before,ammoSnapshot(s),r));assert.equal(s.actor[a].boostId,r.kept?'rocket':null)})

for(const a of ['p','e'])check(()=>{let s=fixture(a,['lens','power','lens','med'],[0,1,1]);s.actor[a].hp--;const first=checkedAction(s,a,'item',0);assert(first);s=first.state;assert(s.actor[a].usedLens&&!s.actor[a].usedItem);const second=checkedAction(s,a,'item',0);assert(second);s=second.state;assert(s.actor[a].usedItem&&s.actor[a].usedLens);assert(!checkedAction(s,a,'item',0));const t=checkedAction(s,a,'shot',a);assert(t.result.kept&&t.state.actor[a].usedLens&&t.state.actor[a].usedItem);assert(!checkedAction(t.state,a,'item',0));const fire=checkedAction(t.state,a,'shot',other(a));assert.equal(fire.result.v,1);assert.equal(fire.result.loss,2);assert.equal(fire.state.turn,other(a));assert(!fire.state.actor[other(a)].usedLens&&!fire.state.actor[other(a)].usedItem)})

// Lens -> med must succeed with an injury regardless of stage, difficulty,
// side, or mixed load order, without consuming/firing any shell.
let lensMedChecks=0;
for(let stage=0;stage<5;stage++)for(const hard of [false,true])for(const side of ['p','e'])for(let n=2;n<=8;n++)for(let bits=1;bits<(1<<n)-1;bits++){
 const q=Array.from({length:n},(_,i)=>(bits>>i)&1);
 let s=fixture(side,['lens','med','power'],q,stage);s.hard=hard;s.actor[side].hp--;
 const hp=s.actor[side].hp,ammo=ammoSummary(s);
 let tx=checkedAction(s,side,'item',0);assert(tx);s=tx.state;
 assert(s.actor[side].usedLens&&!s.actor[side].usedItem);
 assert(usable(s,side,0));tx=checkedAction(s,side,'item',0);assert(tx);s=tx.state;
 assert.equal(s.actor[side].hp,hp+1);assert.deepEqual(s.queue,q);assert.deepEqual(ammoSummary(s),ammo);
 assert(s.actor[side].usedLens&&s.actor[side].usedItem);
 assert(!usable(s,side,0));assert.equal(s.turn,side);lensMedChecks++;
}
for(const side of ['p','e']) {
 let s=fixture(side,['lens','med','power'],[0,1]);s=checkedAction(s,side,'item',0).state;
 assert(!usable(s,side,0));assert(!checkedAction(s,side,'item',0));assert(s.actor[side].inv.includes('med'));
 assert(usable(s,side,1));
 // The same server transaction with online hidden-knowledge state.
 s=initialOnline(1,2,()=>0);s.turn=side;s.queue=[0,1];s.initialCounts=[1,1];s.belief=[[0,1],[1,0]];
 for(const k of ['p','e'])s.actor[k].know=[null,null];
 s.actor[side].hp=4;s.actor[side].inv=['lens','med'];s.actor[side].slots=[0,1];
 s=checkedAction(s,side,'item',0).state;
 assert(usable(s,side,0));s=checkedAction(s,side,'item',0).state;
 assert.equal(s.actor[side].hp,5);assert.deepEqual(s.queue,[0,1]);
}
console.log('PASS:',lensMedChecks,'mixed-load lens then med transactions, full-health protection, online-state compatibility.');
