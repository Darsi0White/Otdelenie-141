import test from 'node:test';
import assert from 'node:assert/strict';
import {newVent,turnBolt,ventOpen,QUIET_MS,newSector,sectorAction,sectorAI,remaining,CELLS,neighbors} from '../sector-7537.mjs';
test('four bolts, quiet cadence, no speed bypass, noise fatal only while guarded',()=>{
 let v=newVent();assert.equal(turnBolt(v,0,0,true),'turn');
 for(let i=1;i<=2;i++)assert.equal(turnBolt(v,0,i*100,true),'noise');
 assert.equal(turnBolt(v,1,300,true),'caught');assert(v.failed);assert.equal(turnBolt(v,1,5000,true),'ignored');
 v=newVent();let t=0;for(let i=0;i<4;i++)for(let j=0;j<3;j++){turnBolt(v,i,t,true);t+=QUIET_MS+40}assert(ventOpen(v));assert(!v.failed);
 v=newVent();turnBolt(v,0,0,false);for(let i=1;i<20;i++)assert.equal(turnBolt(v,1,i*5,false),'jam');assert(!v.failed);assert.equal(v.bolts[1],0);assert.equal(turnBolt(v,1,1000,false),'turn');
});
test('sector scan, no repeat, two turns, no hidden info leaking through AI',()=>{
 const s=newSector(); assert.equal(s.p.relays.size,8);assert.equal(s.e.relays.size,8);assert.equal(neighbors(0).length,3);assert.equal(neighbors(27).length,5);
 const i=[...s.e.relays][0];
 assert.equal(sectorAction(s,'p','scan',i).result,neighbors(i).filter(n=>s.e.relays.has(n)).length);
 assert.equal(sectorAction(s,'p','scan',i),null);
 assert.equal(sectorAction(s,'p','pulse',i).result,true);
 assert.equal(s.turn,'e');assert.equal(remaining(s.e),7);
 assert.equal(sectorAction(s,'p','pulse',0),null);
 assert.equal(sectorAction(s,'e','pulse',-1),null);
 const a=sectorAI(s,()=>.9);s.p.relays=new Set([1,2,3,4,5,6,7,8]);assert.deepEqual(sectorAI(s,()=>.9),a);
});
test('200 full simulated games terminate, invalid repeated commands cannot consume an action',()=>{
 for(let k=0;k<200;k++){let s=newSector();for(let j=0;j<300&&!s.winner;j++){
  const side=s.turn,a=side==='e'?sectorAI(s):{kind:'pulse',i:Array.from({length:CELLS},(_,i)=>i).find(i=>!s.p.marks.has(i))};
  assert(sectorAction(s,side,a.kind,a.i));
 }assert(s.winner);assert.equal(remaining(s[s.winner==='p'?'e':'p']),0)}
});
