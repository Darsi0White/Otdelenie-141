import assert from 'node:assert/strict';
import * as T from '../lib/three.module.mjs';
import {createPrologue,createForest,freedomPose,PROLOGUE_DURATION,createStreamPrologue,advanceStreamCode,chooseStreamViewer,STREAM_CHAT,STREAM_PROLOGUE_DURATION,STREAM_TIMING,STREAM_CUES,STREAM_LINES,createStreamClock} from '../story.mjs';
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
const liveScene=new T.Scene(),entryDoor=new T.Group(),playerChair=new T.Group(),sentinel=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
liveScene.add(entryDoor,playerChair,sentinel);
let sentinelDisposed=false;sentinel.geometry.addEventListener('dispose',()=>sentinelDisposed=true);
const stream=createStreamPrologue(16/9,{root:new T.Group(),chair:new T.Group(),sample(){},dispose(){hostDisposed=true}},()=>.999,{scene:liveScene,entryDoor,playerChair});
let streamSamples=0;
for(const aspect of [9/16,4/3,16/9,21/9])for(const motion of [true,false]){
 for(let ms=0;ms<=STREAM_PROLOGUE_DURATION;ms+=400){
  const shot=stream.sample(ms,aspect,motion);
  finite(shot.scene);finite(shot.camera);
  assert(shot.fade>=0&&shot.fade<=1);assert(shot.glare>=0&&shot.glare<=1);
  if(shot.stream){assert(shot.stream.chat.every(m=>m.at<=ms));assert.equal(shot.stream.invited,ms>=STREAM_TIMING.invite&&ms<STREAM_TIMING.viewer)}
  if(shot.phase==='hall')assert(Math.abs(shot.camera.position.x)<2.5&&shot.camera.position.z>-22.85);
  streamSamples++;
 }
}
assert.equal(stream.sample(1000,16/9).stream.phase,'host');
assert.equal(stream.sample(14000,16/9).stream.phase,'capture');
assert.equal(stream.sample(34500,16/9).stream.selected,'shum');
assert.equal(stream.sample(34500,16/9).stream.connected,false);
assert.equal(stream.sample(37000,16/9).stream.connected,true);
const firstViewer=stream.sample(39000,16/9);assert.equal(firstViewer.phase,'viewer');
assert(stream.viewer.arms.every(a=>!a.base.visible));
const beforePull=stream.viewer.victim.g.position.z;
stream.sample(47950,16/9);assert(stream.viewer.arms.every(a=>a.base.visible));assert(stream.viewer.arms.every(a=>a.h.p.position.z>0));
stream.sample(49200,16/9);assert(stream.viewer.victim.g.position.z<beforePull-1.6);
assert.equal(stream.sample(53000,16/9).phase,'resume');assert.equal(stream.sample(53000,16/9).stream.phase,'host');
const low=stream.sample(59100,16/9);assert(low.camera.position.y<.5);
const initialGuardZ=stream.hall.guards.map(g=>g.root.position.z);
const command=stream.sample(72900,16/9);assert.equal(command.subtitle,'Огнев, Райзен, тащите его сюда.');
assert(stream.hall.guards.every((g,i)=>g.root.position.z>initialGuardZ[i]+3));
const doorObjects=[];stream.hall.scene.traverse(o=>{if(/door/i.test(o.name))doorObjects.push(o.name)});
assert.deepEqual(doorObjects,['EscortDoor']);
assert(!fs.readFileSync(new URL('../story.mjs',import.meta.url),'utf8').includes('ClosedCorridorDoor'));

const left=stream.sample(78200,16/9).camera.getWorldDirection(new T.Vector3()).x;
const right=stream.sample(82000,16/9).camera.getWorldDirection(new T.Vector3()).x;
assert(left<-.1&&right>.1);
const pause1=stream.sample(81900,16/9).camera.position.z,pause2=stream.sample(82600,16/9).camera.position.z;
assert(Math.abs(pause2-pause1)<.45);
const dealer=stream.sample(96000,16/9);assert.equal(dealer.subtitle,'Крупье: Проходи. Тебя уже ждут.');
assert.equal(dealer.scene,liveScene);assert(stream.arrival.dealer.arms[0].arm.rotation.z<-1);assert(entryDoor.rotation.y<-1.5);
let lastDir=null;
for(let ms=STREAM_TIMING.arrival;ms<=STREAM_PROLOGUE_DURATION;ms+=50){
 const d=stream.sample(ms,16/9).camera.getWorldDirection(new T.Vector3());
 if(lastDir)assert(d.angleTo(lastDir)<.32,'no sudden camera reversal at the doorway');lastDir=d;
}
for(const aspect of [9/16,4/3,16/9,21/9]){
 const final=stream.sample(STREAM_PROLOGUE_DURATION,aspect);
 assert.equal(final.fade,0);assert.equal(final.scene,liveScene);assert.equal(entryDoor.rotation.y,0);
 assert(stream.arrival.guards.every(g=>!g.root.visible)&&!stream.arrival.dealer.root.visible);
 const z=aspect<.85?3.75:aspect<1.25?3.45:aspect<1.65?3.20:3.04,y=aspect<.85?2.36:2.16;
 assert(final.camera.position.distanceTo(new T.Vector3(0,y,z))<1e-8);
 assert.equal(final.camera.fov,aspect<.85?82:aspect<1.3?68:59);
}
assert(STREAM_CUES.every((cue,i)=>cue.at>=0&&cue.at<STREAM_PROLOGUE_DURATION&&(!i||cue.at>=STREAM_CUES[i-1].at)));
for(const cue of STREAM_CUES)if(cue.id.startsWith('story-'))assert(fs.existsSync(new URL('../assets/'+cue.id+'.mp3',import.meta.url)));
const lines=STREAM_LINES.filter(l=>l.voice);
assert.deepEqual(lines.map(l=>l.voice),[1,2,3,4,5,6,7,8,9]);
for(const [i,l] of lines.entries()){
 assert(l.end>l.start&&(!i||lines[i-1].end<l.start));
 const shot=stream.sample((l.start+l.end)/2,16/9);
 assert.equal(shot.subtitle,l.text);
 assert.equal(shot.phase,i===8?'resume':'studio');
}
assert(lines[7].end<STREAM_TIMING.viewer&&lines[8].start>STREAM_TIMING.resume);
assert(fs.statSync(new URL('../assets/gleb-prologue.mp3',import.meta.url)).size>200000);
stream.dispose();assert(hostDisposed);assert(!sentinelDisposed&&sentinel.parent===liveScene);assert(!liveScene.getObjectByName('StreamArrivalActors'));assert.equal(entryDoor.rotation.y,0);
assert.match(code,/withStory==='stream'&&stage===0&&isDemo&&streamTestUnlocked/);
assert.match(code,/createStreamPrologue\(camera.aspect,makeStreamHost\(\),Math.random,\{scene,entryDoor,playerChair\}\)/);
console.log('PASS:',streamSamples,'stream frames, code, simulated selection, monitor abduction, resumed broadcast, waking, doorless corridor, pauses, dealer, live room, seamless seat, cleanup, sound cues, separate demo.');

const audio={currentTime:0,paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
const speaking=[];
const clock=createStreamClock({now:0,volume:.4,makeAudio:url=>{assert(url.includes('gleb-prologue.mp3'));return audio},onSpeaking:v=>speaking.push(v)});
assert.equal(audio.volume,.4);assert(!audio.paused);
for(const l of lines){
 audio.currentTime=l.start/1000+.1;
 assert(Math.abs(clock.tick(l.start+300)-l.start-100)<.01);
 assert.equal(speaking.at(-1),true);
 audio.currentTime=(l.end+100)/1000;clock.tick(l.end+300);assert.equal(speaking.at(-1),false);
}
assert.equal(speaking.length,18);
audio.currentTime=56;audio.ended=true;assert.equal(clock.tick(56400),56000);
assert.equal(clock.tick(57900),57500);clock.dispose();
audio.ended=false;audio.currentTime=.9;
const again=createStreamClock({now:0,volume:.25,makeAudio:()=>audio,onSpeaking:v=>speaking.push(v)});
again.tick(1000);again.visibility(true,1000);assert(audio.paused);assert.equal(speaking.at(-1),false);
assert.equal(again.tick(15000),900);again.visibility(false,15000);assert(!audio.paused);
again.setVolume(.12);assert.equal(audio.volume,.12);
audio.currentTime=1.5;assert.equal(again.tick(15600),1500);again.dispose();assert(audio.paused);assert.equal(speaking.at(-1),false);
const muted=createStreamClock({now:200,volume:0,makeAudio(){throw Error('muted')},onSpeaking(){assert.fail()}});
assert.equal(muted.tick(1000),800);muted.dispose();
const failed=createStreamClock({now:0,volume:1,makeAudio:()=>({...audio,play(){return Promise.reject(Error('blocked'))}}),onSpeaking(){assert.fail()}});
await Promise.resolve();assert.equal(failed.tick(900),900);failed.dispose();
console.log('PASS: all nine subtitles, narration clock, ducking, resume, skip, mute and playback fallback.');
