import assert from 'node:assert/strict';
import {initial,ammoSummary,ammoSnapshot,checkedAction,replenish,validLoad,validItem,validShot,validAmmoView,certainShellAt,inspectionProof,proofCurrent,auditAmmo,slavikHelp,other} from '../rules.mjs';
function fixture(q,hard){const s=initial(4,hard);s.queue=[...q];s.cycle=1;s.ammoRevision=1;s.initialCounts=[q.filter(Boolean).length,q.filter(v=>!v).length];s.ammoAudit={loaded:[...q],events:[]};s.belief=[[...q]];for(const a of ['p','e']){s.actor[a].know=q.map(()=>null);s.actor[a].hp=s.actor[a].max=30;}return s}
function prepare(s,a,id){s.turn=a;s.actor[a].inv=[id];s.actor[a].slots=[0];s.actor[a].usedItem=false;s.actor[a].usedLens=false;}
function view(s,side='p'){return {...s,online:true,ammo:ammoSummary(s),queue:s.queue.map(()=>null),actor:{p:{...s.actor[side]},e:{...s.actor[other(side)],know:s.queue.map(()=>null)}}}}
function actual(s,q){assert.deepEqual(s.queue,q);assert.equal(ammoSummary(s).hot,q.filter(Boolean).length);assert.equal(ammoSummary(s).blank,q.filter(v=>!v).length);assert(auditAmmo(s));assert(validAmmoView(s));for(const a of ['p','e'])for(let i=0;i<q.length;i++){assert(s.actor[a].know[i]===null||s.actor[a].know[i]===q[i]);const v=certainShellAt(s,i,a);assert(v===null||v===q[i])}}
function scan(s,id,random){prepare(s,'p',id);const prev=ammoSnapshot(view(s)),tx=checkedAction(s,'p','item',0,random);assert(tx);assert(validItem(prev,view(tx.state),tx.result,'p'));const proof=inspectionProof(tx.state,tx.result);assert(proof&&proofCurrent(view(tx.state),proof));for(let i=0;i<proof.positions.length;i++)assert.equal(proof.values[i],s.queue[proof.positions[i]-1]);return {s:tx.state,proof}}
let combos=0,transforms=0,shots=0,checks=0;
for(const hard of [false,true])for(let n=1;n<=8;n++)for(let bits=0;bits<1<<n;bits++){
 const q=Array.from({length:n},(_,i)=>(bits>>i)&1);
 for(const id of ['lens','mirror','gpu','vape']){
  const positions=id==='vape'?[...q.keys()]:[0];
  for(const pos of positions){
   const {s:scanned,proof}=scan(fixture(q,hard),id,()=> (pos+.5)/n);actual(scanned,q);checks++;
   for(const mut of ['token','beer','hookah','doll','uga','shot','shuffle']){
    if(n===1&&['doll','shuffle'].includes(mut))continue;
    let s=structuredClone(scanned),expected=[...q],tx;
    if(mut==='shuffle'){
     s.turn='e';s.actor.e.hp=3;tx=slavikHelp(s,()=>0);assert(tx);expected=[...q.slice(1),q[0]];
     assert(tx.state.actor.p.know.every(v=>v===null));
    }else if(mut==='shot'){
     s.turn='p';tx=checkedAction(s,'p','shot','p');assert.equal(tx.result.v,expected.shift());assert(validShot(ammoSnapshot(view(s)),ammoSnapshot(view(tx.state)),tx.result));shots++;
    }else{
     prepare(s,'p',mut);tx=checkedAction(s,'p','item',0,()=>.5);assert(tx);
     assert(validItem(ammoSnapshot(view(s)),view(tx.state),tx.result,'p'));
     if(mut==='token'||mut==='beer')assert.equal(tx.result.changed[0],expected.shift());
     if(mut==='hookah')assert.equal(tx.result.changed[0],expected.pop());
     if(mut==='doll')[expected[0],expected[n-1]]=[expected[n-1],expected[0]];
     if(mut==='uga')expected[0]^=1;
    }
    s=tx.state;transforms++;actual(s,expected);assert(!proofCurrent(s,proof));assert(!proofCurrent(view(s),proof));
    // Reload must discard every reading even when the new load repeats the same types.
    if(!expected.length){const before=ammoSnapshot(s),r=replenish(s,()=>.4);assert(validLoad(before,s,r));assert(!proofCurrent(s,proof));assert(s.actor.p.know.every(v=>v===null));expected=[...s.queue]}
    // Fresh inspection after any mutation must read the new order, not the pre-mutation result.
    s.actor.p.know=expected.map(()=>null);
    const fresh=scan(s,'mirror',()=>.5);assert.equal(fresh.proof.values[0],expected.at(-1));assert(proofCurrent(fresh.s,fresh.proof));checks++;
    s=fresh.s;while(expected.length){s.turn='p';const b=ammoSnapshot(view(s)),r=checkedAction(s,'p','shot','p');assert(validShot(b,ammoSnapshot(view(r.state)),r.result));assert.equal(r.result.v,expected.shift());assert.equal(r.result.loss,r.result.v);s=r.state;actual(s,expected);shots++;}
   }
  }
 }
 combos++;
}
for(const q of [[0,1],[1,0]])for(const hard of [false,true]){
 const s=fixture([1,...q],hard);s.turn='e';s.actor.e.hp=3;s.actor.p.know=[1,...q];
 const shuffled=slavikHelp(s,()=>.999).state;
 const afterEnemy=checkedAction(shuffled,'e','shot','p').state;
 const fresh=scan(afterEnemy,'mirror',()=>.5),known=fresh.proof.values[0];
 assert.equal(known,q[1]);assert.equal(certainShellAt(fresh.s,0),hard?null:1-known);
 const fired=checkedAction(fresh.s,'p','shot','p');assert.equal(fired.result.v,1-known);assert.equal(fired.result.loss,1-known);
 const corrupted={...fresh.proof,values:[1-known]};assert(!proofCurrent(fresh.s,corrupted));
}
console.log('PASS:',combos,'remaining shell configurations;',transforms,'mutations;',checks,'fresh inspections;',shots,'shots incl. post-shuffle camera and projected online state');
