import test from 'node:test';
import assert from 'node:assert/strict';
import {newVent,turnBolt,ventOpen,SECRET_STAGE} from '../vent-rules.mjs';
import {initial,replenish,CHAR,aiItem,aiTarget,validAmmoView,shot,ITEMS} from '../public-staging/rules-vent.mjs';
import {readFileSync} from 'node:fs';
test('four bolts with deliberate intervals, no alarm',()=>{
 const v=newVent();let n=0;
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){assert.equal(turnBolt(v,i,n,true),i===3&&j===2?'open':'turn');n+=900}
 assert(ventOpen(v));assert.equal(v.failed,false);
});
test('repeated rapid press across bolts warns twice then catches',()=>{
 const v=newVent();assert.equal(turnBolt(v,0,0,true),'turn');
 assert.equal(turnBolt(v,0,100,true),'warning');assert.equal(turnBolt(v,1,200,true),'warning');
 assert.equal(turnBolt(v,2,300,true),'caught');assert(v.failed);assert.equal(turnBolt(v,3,2000,true),'ignored');
});
test('slow down after warning; after victory and in duct cannot be killed by noise',()=>{
 const v=newVent();turnBolt(v,0,0,true);turnBolt(v,1,100,true);assert.equal(turnBolt(v,1,2400,true),'turn');assert.equal(v.impatience,0);
 const d=newVent();turnBolt(d,0,0,false);for(let n=1;n<12;n++)assert.equal(turnBolt(d,1,n*30,false),'jam');
 assert.equal(d.failed,false);assert.equal(turnBolt(d,1,1400,false),'turn');
});
test('Poisonika uses ordinary ammunition and AI, never receives any inventory items',()=>{
 assert.equal(CHAR[SECRET_STAGE].id,'poisonika');assert.deepEqual(CHAR[SECRET_STAGE].pool,[]);
 for(let g=0;g<30;g++){const s=initial(SECRET_STAGE,false);let rounds=0;for(let i=0;i<100&&!s.winner;i++){
 if(!s.queue.length){replenish(s);rounds++;assert(validAmmoView(s));assert.equal(s.actor.e.inv.length,0);assert(s.actor.p.inv.length>0);}
 assert.equal(aiItem(s,'e'),-1);const r=shot(s,s.turn,aiTarget(s,s.turn));assert(r);assert(validAmmoView(s));
 }assert(rounds>0);assert(s.winner);}
});
test('test site alone includes direct 3D bolts, no modal or noise meter',()=>{
 const s=readFileSync(new URL('../public-staging/game-vent.mjs',import.meta.url),'utf8');
 assert.match(s,/register\(b,\{type:'vent-bolt'/);assert.match(s,/ductPick\(e\)/);assert.match(s,/start\(SECRET_STAGE,wasDemo\)/);assert.doesNotMatch(s,/vent-meter|secret-panel|sector-board/);
 assert.match(s,/start\(next,wasDemo\)/);assert.match(s,/state.stage===SECRET_STAGE\)return demo\?null:1/);
});

test('Poisonika hair uses the continuous sculpt only; no extra rear or temple clumps',()=>{
 const s=readFileSync(new URL('../public-staging/game-vent.mjs',import.meta.url),'utf8');
 const features=s.slice(s.indexOf('function addHeadFeatures('),s.indexOf('function makeOpponent('));
 const actor=s.slice(s.indexOf('function makeOpponent('),s.indexOf('// Neck is seated into the shoulder geometry'));
 assert.doesNotMatch(features,/d.id==='poisonika'/);
 assert.doesNotMatch(actor,/d.id==='poisonika'/);
 assert.match(s,/d.id==='poisonika'&&dense\[i\]\[0\]<\.445/);
 assert.match(readFileSync(new URL('../public-staging/index.html',import.meta.url),'utf8'),/game-vent\.mjs\?v=balance3/);
});

test('Trial balance: Rostik has 6 HP, Narek still 6 HP and all seven cards; strongest draws are rarer',()=>{
 assert.equal(initial(1).actor.e.max,6);
 assert.equal(initial(1).actor.p.max,5);
 assert.equal(initial(3).actor.e.max,6);
 assert.equal(ITEMS.elite.heal,2);
 assert.equal(CHAR[3].pool.length,7);
 let seed=21731,counts={};
 const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
 for(let i=0;i<2000;i++){
  const s=initial(3);replenish(s,rng);
  assert.equal(s.actor.e.inv.length,4);
  for(const id of s.actor.e.inv)counts[id]=(counts[id]||0)+1;
 }
 for(const id of CHAR[3].pool)assert(counts[id]>0);
 const share=(counts.sparky+counts.elite)/8000;
 assert(share>.17&&share<.24, 'Expected moderate reduction; got '+share);
 const src=readFileSync(new URL('../public-staging/game-vent.mjs',import.meta.url),'utf8');
 assert.match(src,/poisonika\.webp\?v=approved3/);
 const portrait=readFileSync(new URL('../public-staging/assets/poisonika.webp',import.meta.url));
 assert(portrait.equals(Buffer.from(readFileSync(new URL('../poisonika-art.b64',import.meta.url),'utf8').trim(),'base64')));
});
