import assert from 'node:assert/strict';
import * as T from '../lib/three.module.mjs';
import {createFinale,FINALE_TIMING,createForest,freedomPose,createStreamPrologue,chooseStreamViewer,STREAM_CHAT,STREAM_PROLOGUE_DURATION,STREAM_TIMING,STREAM_CUES,STREAM_LINES,HALL_DOORS,roomHandoff,createStreamClock} from '../story.mjs';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(256,256)};
function finite(root){root.traverse(o=>assert([...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()].every(Number.isFinite)))}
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
assert.match(code,/\$\('start'\)\.onclick=\(\)=>start\(0,false,true\)/);assert.match(code,/if\(withStory&&stage===0&&!isDemo\)beginPrologue\(/);
assert.match(code,/s\.stage===CHAR\.length-1&&!s\.online\).*runTransition\('freedom',finishResults\)/);
assert.match(code,/if\(transitionAnim!==a\)return/);assert.match(code,/if\(skipStory\(\)\)/);
console.log('PASS: forest path, cleanup and campaign/online gating.');

for(const text of ['Когда элден ринг?','139','лулумбочка придет?','газява','Лера Морфи','давай кукинг','додеп в кс ждем','бк в доте будет?'])assert(STREAM_CHAT.some(m=>m.text===text));
for(let i=1;i<STREAM_CHAT.length;i++)assert(STREAM_CHAT[i-1].at<STREAM_CHAT[i].at);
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
  if(shot.phase==='hall')assert(Math.abs(shot.camera.position.x)<2.5&&shot.camera.position.z>-39.8);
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
assert(doorObjects.includes('EscortDoor'));assert.equal(doorObjects.filter(x=>x.startsWith('ClosedCorridorDoor')).length,8);
const initialDoors=stream.hall.doors.map(d=>d.quaternion.clone());
for(const [i,d] of HALL_DOORS.entries()){
 const shot=stream.sample(d.at+250,16/9,true);
 assert(Math.sign(shot.camera.getWorldDirection(new T.Vector3()).x)===d.side);
 assert(Math.abs(shot.camera.position.z-d.z)<2.1);
 assert.equal(shot.subtitle,d.text);
 if(i)assert(d.at-HALL_DOORS[i-1].at-HALL_DOORS[i-1].duration>1800);
 assert(stream.hall.doors.every((door,j)=>door.quaternion.equals(initialDoors[j])));
}
for(let i=0;i<4;i++){const h=roomHandoff(i);assert(h.unlock<h.openEnd&&h.openEnd<h.walk&&h.walk<h.duration);if(i===3){assert.equal(h.cue,'story-next-gleb');assert(fs.existsSync(new URL('../assets/story-next-gleb.mp3',import.meta.url)));assert(h.cueEnd<h.unlock)}else{assert(h.cue&&h.cueAt>h.unlock&&h.cueEnd<h.walk);assert(fs.existsSync(new URL('../assets/'+h.cue+'.mp3',import.meta.url)))}}
const dealer=stream.sample(112000,16/9);assert.equal(dealer.subtitle,'Крупье: Проходи. Тебя уже ждут.');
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
const recorded=STREAM_CUES.filter(c=>c.recorded);assert.deepEqual(recorded.map(c=>c.id),['story-player-wake','story-player-hear','story-command',...HALL_DOORS.map(d=>d.id),'story-dealer']);
for(const cue of recorded){assert.equal(STREAM_LINES.find(l=>l.start===cue.at)?.start,cue.at);assert(stream.sample(cue.at+100,16/9).subtitle);}
assert.match(code,/if\(cue\.recorded\).*voices\.play\(cue\.id,/);
assert.match(code,/if\(p\.recordingPlayed\)voices\.stop\(\)/);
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
assert(!/streamTestUnlocked|createPrologue\b|withStory==='stream'/.test(code));
assert.match(code,/createStreamPrologue\(camera.aspect,makeStreamHost\(\),Math.random,\{scene,entryDoor,playerChair\}\)/);
console.log('PASS:',streamSamples,'stream frames, simulated selection, monitor abduction, resumed broadcast, waking, closed corridor doors, pauses, dealer, live room, seamless seat, cleanup, sound cues, campaign introduction.');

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

// Exercise the actual campaign start and cutscene cleanup path with stubbed rendering/audio.
const startSrc=code.slice(code.indexOf('function start(stage,'),code.indexOf('function completeTransition('));
const endSrc=code.slice(code.indexOf('function endPrologue(){'),code.indexOf('function hallVoiceGain('));
const skipSrc=code.slice(code.indexOf('function skipStory(){'),code.indexOf('function start(stage,'));
function exerciseStart(stage,isDemo,withStory,hard,skip){
 const events=[],saved=[],fade={style:{}};
 const deps={ensureGameScene:()=>true,
  $:()=>fade,game:{classList:{remove(){}}},CHAR:Array.from({length:5},()=>({line:'',name:'Витя'})),ROOMDATA:Array.from({length:5},()=>({sub:'',label:''})),
  localStorage:{setItem:(k,v)=>saved.push([k,JSON.parse(v)])},
  initial:(stage,hard)=>({stage,hard}),cleanAnim(){},hideCinema(){},closeHint(){},hideModal(){},log(){},startMusic(){},render(){},
  sound:id=>events.push(id),runTransition:(type,done)=>{events.push(type);done()},cinematic(){},
  beginPrologue:done=>{events.push('prologue');return {done,narration:{dispose(){events.push('stopVoice')}},visual:{dispose(){events.push('dispose')}}}},
  stopStreamEffects(){events.push('stopEffects')},storyControls(show){events.push('storyControls:'+show)},
  settleEntryCamera(){events.push('seat')},playCharacterVoice:event=>events.push('voice:'+event),
  delayAfterVoice:done=>done(),loadRound(){events.push('load')}
 };
 return new Function(...Object.keys(deps),'stage','isDemo','withStory','hard','skip','events','saved',
  `let online=null,epoch=0,demo=false,s,busy,armed,checkpoint,prologue=null,transitionAnim=null;
   const begin=beginPrologue;beginPrologue=done=>{prologue=begin(done)};
   ${startSrc}\n${endSrc}\n${skipSrc}
   start(stage,isDemo,withStory);
   if(prologue){if(skip)assertSkip();else endPrologue()}
   function assertSkip(){if(!skipStory()||skipStory())throw Error('skip must finish exactly once')}
   return {events,saved,demo,stage:s.stage,hard:s.hard};`
 )(...Object.values(deps),stage,isDemo,withStory,hard,skip,events,saved);
}
for(const hard of [false,true])for(const skip of [false,true]){
 const result=exerciseStart(0,false,true,hard,skip);
 assert.deepEqual(result.events,['prologue','stopVoice','stopEffects','dispose','storyControls:false','seat','voice:entry','load']);
 assert.deepEqual(result.saved,[['141-v4-checkpoint',{stage:0,hard}]]);
 assert.equal(result.demo,false);assert.equal(result.hard,hard);
}
for(const [stage,demo] of [[0,true],[0,false],[2,false],[4,true]]){
 const result=exerciseStart(stage,demo,false,true,false);
 assert.deepEqual(result.events,['door','entry','load']);
 assert.equal(result.saved.length,demo?0:1);
 assert.equal(result.stage,stage);
}
console.log('PASS: new campaign starts and saves, normal completion and skip enter Vitya once; checkpoint, retry and demo bypass story.');

const finale=createFinale(16/9), F=FINALE_TIMING;
for(const aspect of [9/16,4/3,16/9,21/9]){
 for(const ms of [F.room,F.room+1000,F.door,F.open,F.outside,F.run,F.pull,F.pull+2750,F.voice,F.desk,F.desk+2000,F.end]){
  const shot=finale.sample(ms,aspect,true);finite(shot.scene);finite(shot.camera);
  assert(shot.fade>=0&&shot.fade<=1&&shot.glare>=0&&shot.glare<=1);
  if(ms>=F.pull+2750&&ms<F.desk){
   shot.camera.updateMatrixWorld(true);finale.runner.updateMatrixWorld(true);
   const p=finale.runner.position.clone().add(new T.Vector3(0,1.3,0)).project(shot.camera);
   assert(finale.runner.visible&&Math.abs(p.x)<.8&&Math.abs(p.y)<.8&&p.z<1);
  }
 }
}
assert.equal(finale.sample(F.room,16/9).phase,'passage');assert.equal(finale.exit.rotation.y,0);
finale.sample(F.open,16/9);assert(finale.exit.rotation.y>1.5);
assert.equal(finale.sample(F.outside+1000,16/9).phase,'forest');assert(!finale.runner.visible);
assert.equal(finale.sample(F.voice+100,16/9).subtitle,'Проснись, ты в матрице.');
assert.equal(finale.sample(F.end,16/9).phase,'wake');assert.equal(finale.desk.surface.name,'OfflineMonitor');
assert.equal(finale.sample(F.end,16/9).fade,0);
for(const aspect of [9/16,4/3,16/9,21/9]){
 const first=finale.sample(F.desk+400,aspect);assert(first.fade>0&&!finale.desk.victim.g.visible);
 const before=finale.sample(F.desk+3000,aspect).camera.position.clone();
 const after=finale.sample(F.end,aspect);assert(finale.desk.victim.g.visible&&after.camera.position.distanceTo(before)>2);
 after.camera.updateMatrixWorld(true);finale.desk.scene.updateMatrixWorld(true);
 const head=finale.desk.victim.head.getWorldPosition(new T.Vector3()).project(after.camera);
 assert(Math.abs(head.x)<.8&&Math.abs(head.y)<.8&&head.z<1,'seated player visible after pullback');
 const monitor=finale.desk.surface.getWorldPosition(new T.Vector3()).project(after.camera);
 assert(Math.abs(monitor.x)<.85&&Math.abs(monitor.y)<.85,'monitor visible after pullback');
}
assert(code.includes('ВЫ УСПЕШНО ПРОШЛИ ИГРУ'));
for(const id of ['story-finale-wake','story-forest-ambience','story-dealer','story-next-gleb'])assert(fs.statSync(new URL('../assets/'+id+'.mp3',import.meta.url)).size>1000);
finale.dispose();console.log('PASS: new finale, opening door, daylight, first person, third person runner and offline monitor across aspect ratios.');
