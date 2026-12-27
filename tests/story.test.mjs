import assert from 'node:assert/strict';
import * as T from '../lib/three.module.mjs';
import {createPrologue,createForest,freedomPose,PROLOGUE_DURATION,createStreamPrologue,advanceStreamCode,chooseStreamViewer,STREAM_CHAT,STREAM_PROLOGUE_DURATION} from '../story.mjs';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(256,256)};
let samples=0;
function finite(root){root.traverse(o=>assert([...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()].every(Number.isFinite)))}
const p=createPrologue();
for(const aspect of [9/16,4/3,16/9,21/9]){
 for(const motion of [false,true]){
  for(let ms=0;ms<=PROLOGUE_DURATION;ms+=125){const f=p.sample(ms,aspect,motion);finite(f.camera);finite(f.scene);assert(f.fade>=0&&f.fade<=1);assert(f.glare>=0&&f.glare<=1);samples++}
 }
}
p.sample(1200,16/9);assert.equal(p.desk.arms.filter(a=>a.base.visible).length,0);
const before=p.desk.victim.g.position.z;
p.sample(3980,16/9);assert.equal(p.desk.arms.filter(a=>a.base.visible).length,2);
for(const a of p.desk.arms)assert(a.h.p.position.z>0,'both arms reach out from monitor');
p.sample(5550,16/9);assert(p.desk.victim.g.position.z<before-1.1,'victim pulled toward monitor');
const guardEarly=p.sample(6500,16/9);assert.equal(guardEarly.subtitle,'');
const early=p.hall.guards.map(g=>g.root.position.z);
const guardLate=p.sample(8900,16/9);assert.equal(guardLate.subtitle,'Огнев, Райзен, тащите его сюда.');
for(let i=0;i<2;i++)assert(p.hall.guards[i].root.position.z>early[i]+2,'both guards approach');
const bright=p.sample(10600,16/9,true),dim=p.sample(10600,16/9,false);
assert(bright.glare>.7&&dim.glare<bright.glare,'flashlight and reduced-motion setting');
assert(p.sample(PROLOGUE_DURATION,16/9).fade>.99,'fade before first room');
p.dispose();
const f=createForest();
assert.equal(f.root.name,'FreedomWoodland');assert.deepEqual(f.root.position.toArray(),[3.07,0,-4.75]);
for(const name of ['ForestGround','BirchCanopies','PineCanopies','GrassBlades','Wildflowers','PathGravel'])assert(f.root.getObjectByName(name),name);
const sky=f.root.getObjectByName('WoodlandSky');assert(sky&&sky.material.side===T.BackSide&&sky.geometry.parameters.radius===90);
f.root.updateMatrixWorld(true);
const cam=new T.PerspectiveCamera(82,9/16,.12,150);
for(const t of [.54,.66,.82,1]){
 const pose=freedomPose(t,3.75,2.36);cam.position.copy(pose.pos);cam.lookAt(pose.look);cam.updateMatrixWorld(true);
 for(const x of [-.99,0,.99])for(const y of [-.99,0,.99]){
  let ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x,y),cam);let hit=ray.intersectObject(sky)[0];assert(hit&&hit.point.clone().project(cam).z<1,'sky must cover every viewport corner without far-plane clipping');
 }
}
const matrix=new T.Matrix4(),v=new T.Vector3();
for(let name of ['BirchTrunks','PineTrunks']){
 let trees=f.root.getObjectByName(name);for(let i=0;i<trees.count;i++){trees.getMatrixAt(i,matrix);v.setFromMatrixPosition(matrix);assert(Math.abs(v.x)>1.1||v.z<-14,'tree blocks initial trail')}
}
const a=freedomPose(.53,3.04,2.16,()=>({pos:new T.Vector3(3.07,2.25,-4.95),look:new T.Vector3(3.07,1.75,-6.2)}));const b=freedomPose(.530001,3.04,2.16);
assert(a.pos.distanceTo(b.pos)<.002,'seamless doorway transition');
assert(freedomPose(1,3.04,2.16).pos.z<-11,'camera exits building');
let disposed=false;f.root.getObjectByName('ForestGround').geometry.addEventListener('dispose',()=>disposed=true);let sc=new T.Scene();sc.add(f.root);f.dispose();assert(disposed&&!sc.children.length,'forest cleanup');
const code=fs.readFileSync(new URL('../game.mjs',import.meta.url),'utf8');
assert.match(code,/\$\('start'\)\.onclick=\(\)=>start\(0,false,true\)/);assert.match(code,/if\(withStory&&stage===0&&!isDemo\)beginPrologue\(enter\)/);
assert.match(code,/s\.stage===CHAR\.length-1&&!s\.online\).*runTransition\('freedom',finishResults\)/);
assert.match(code,/if\(transitionAnim!==a\)return/);assert.match(code,/if\(skipStory\(\)\)/);
console.log('PASS:',samples,'prologue samples, both hands, pull, guards, exact subtitle, glare, forest path, cleanup and campaign/online gating.');

let buffer='';
for (const key of '1236') {const a=advanceStreamCode(buffer,key);buffer=a.buffer;assert(!a.unlocked)}
assert(advanceStreamCode(buffer,'1').unlocked);
assert.equal(advanceStreamCode('236','x').buffer,'');
assert.equal(chooseStreamViewer(STREAM_CHAT,()=>0),'tankist_141');
assert.equal(chooseStreamViewer(STREAM_CHAT,()=>.999),'shum');
assert.equal(chooseStreamViewer([{name:'x',text:'Hi'}]),null);
let hostDisposed=false;
const stream=createStreamPrologue(16/9,{root:new T.Group(),chair:new T.Group(),sample(){},dispose(){hostDisposed=true}},()=>.999);
let streamSamples=0;
for(const aspect of [9/16,4/3,16/9,21/9])for(const motion of [true,false]){
 for(let ms=0;ms<=STREAM_PROLOGUE_DURATION;ms+=200){
  const shot=stream.sample(ms,aspect,motion);
  finite(shot.scene);finite(shot.camera);
  assert(shot.fade>=0&&shot.fade<=1);assert(shot.glare>=0&&shot.glare<=1);
  if(ms>=29400){assert(Math.abs(shot.camera.position.x)<2.5&&shot.camera.position.z>-13.88);assert.equal(shot.stream,null)}
  else{assert(shot.stream.chat.every(m=>m.at<=ms));assert.equal(shot.stream.invited,ms>=15200)}
  streamSamples++;
 }
}
assert.equal(stream.sample(1000,16/9).stream.phase,'host');
assert.equal(stream.sample(10000,16/9).stream.phase,'capture');
assert.equal(stream.sample(26000,16/9).stream.selected,'shum');
assert.equal(stream.sample(26000,16/9).stream.connected,false);
assert.equal(stream.sample(28000,16/9).stream.connected,true);
stream.sample(29800,16/9);const initialGuardZ=stream.hall.guards.map(g=>g.root.position.z);
const command=stream.sample(33300,16/9);assert.equal(command.subtitle,'Огнев, Райзен, тащите его сюда.');
assert(stream.hall.guards.every((g,i)=>g.root.position.z>initialGuardZ[i]+3));
const dealer=stream.sample(43200,16/9);assert.equal(dealer.subtitle,'Крупье: Проходи. Тебя уже ждут.');
assert(stream.hall.dealer.arms[1].arm.rotation.z>1);
assert(stream.sample(STREAM_PROLOGUE_DURATION,16/9).fade>.99);
stream.dispose();assert(hostDisposed);
assert.match(code,/withStory==='stream'&&stage===0&&isDemo&&streamTestUnlocked/);
console.log('PASS:',streamSamples,'stream frames, code, simulated chat participant selection, exact lines, escort, safe camera, dealer, cleanup, separate demo.');
