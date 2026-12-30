import test from 'node:test';
import assert from 'node:assert/strict';
import {newVent,turnBolt,ventOpen,SECRET_STAGE} from '../vent-rules.mjs';
import {initial,replenish,CHAR,aiItem,aiTarget,validAmmoView,shot} from '../public-staging/rules-vent.mjs';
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
