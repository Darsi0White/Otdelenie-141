import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createVoiceGate,createVoicePlayer,createPhoneSpeaker,VOICE_WATCHDOG_MS} from '../voice.mjs';
const source=fs.readFileSync(new URL('../game.mjs',import.meta.url),'utf8');
const timing=source.slice(source.indexOf('async function waitGameplay('),source.indexOf('const heartSvg='));
const flush=async()=>{for(let i=0;i<16;i++)await Promise.resolve()};
const voiceGate=createVoiceGate();
const timers=[];
const delayControl=new Function('voiceGate','wait',timing+"\nlet epoch=0,mode='play';return {waitGameplay,delayAfterVoice,leave(){epoch++},setMode(v){mode=v}}")(voiceGate,ms=>new Promise(resolve=>timers.push({ms,resolve})));
let reject=false,clips=[];
const char= createVoicePlayer(url=>{
 const listeners={};
 const a={url,paused:true,volume:0,currentTime:0,addEventListener(k,f){(listeners[k]??=[]).push(f)},emit(k){for(const f of listeners[k]||[])f()},play(){this.paused=false;return reject?Promise.reject(Error('blocked')):Promise.resolve()},pause(){this.paused=true;this.emit('pause')}};
 clips.push(a);return a;
},playing=>voiceGate.set('character',playing));
const phoneClips=[];
const ph=createPhoneSpeaker(null,playing=>voiceGate.set('phone',playing),null,url=>{const a={url,paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};phoneClips.push(a);return a},()=>0);
const clip=key=>clips.find(x=>x.url.includes('/'+key+'.mp3'));
let next=0;
char.setVolume(.5);
for(const a of clips){
 // Each individual recording blocks progression after the animation is complete.
 const file=a.url.split('/').at(-1).split('?')[0].replace('.mp3','');
 const key=file.startsWith('vitya-')?file.slice(6):file;
 char.reset();assert(char.play(key),key);assert(voiceGate.busy);
 delayControl.delayAfterVoice(()=>next++,100);const expected=next;
 timers.shift().resolve();await flush();assert.equal(next,expected,'no early action '+file);
 a.emit('ended');await flush();assert.equal(next,expected+1,'continue after ended '+file);assert(!voiceGate.busy);
}
// Phone: the greeting and answer are one indivisible gate, not separate turns.
ph.setVolume(.5);assert(ph.play('Патрон номер 1. Боевой.',true));
const intro=phoneClips.find(a=>a.url.includes('rostik-phone.mp3')),answer=phoneClips.find(a=>a.url.includes('phone-1-1.mp3'));
let done=false;delayControl.waitGameplay().then(()=>done=true);
intro.onended();await flush();assert(!done&&voiceGate.busy&&!answer.paused);
answer.onended();await flush();assert(done&&!voiceGate.busy);
// Mute, media errors, rejected autoplay, cancellation and abandoned room.
char.reset();char.setVolume(0);assert(!char.play('entry'));assert(!voiceGate.busy);
char.setVolume(.7);assert(char.play('entry'));done=false;voiceGate.wait().then(()=>done=true);clip('vitya-entry').emit('error');await flush();assert(done);
reject=true;char.play('entry');await flush();assert(!voiceGate.busy);reject=false;
char.play('entry');let stale=false;delayControl.delayAfterVoice(()=>stale=true);delayControl.leave();char.reset();await flush();assert(!stale);
char.play('entry');char.setVolume(0);assert(!voiceGate.busy);
ph.setVolume(0);assert(!ph.play('Патрон номер 1. Боевой.',true));assert(!voiceGate.busy);
// Watchdog releases a stalled media source; use controlled timers rather than sleeping.
const oldSet=globalThis.setTimeout,oldClear=globalThis.clearTimeout;
let watchdog=null,timeoutMs=0;
try{
 globalThis.setTimeout=(fn,ms)=>{watchdog=fn;timeoutMs=ms;return 99};globalThis.clearTimeout=()=>{};
 char.setVolume(.5);char.reset();assert(char.play('entry'));assert(voiceGate.busy);assert.equal(timeoutMs,VOICE_WATCHDOG_MS);
 watchdog();assert(!voiceGate.busy);
}finally{globalThis.setTimeout=oldSet;globalThis.clearTimeout=oldClear;char.reset()}

// Run actual event-draining and action-sending functions with isolated state/socket/scene stubs.
// A confirmed item is displayed once; a later event and network request must wait.
const onlineCode=source.slice(source.indexOf('async function drainOnline('),source.indexOf("$('story-skip').onclick"));
const makeOnline=new Function('voiceGate',timing+onlineCode+`
 let s={turn:'p',winner:null},busy=false,armed=false,lastShotVisual=null,held=null,mode='play',epoch=0;
 const ctx={matched:true,finished:false,processing:false,pending:false,applied:0,received:2,round:1,events:[
  {kind:'item',revision:1,actor:'p',index:0,result:{id:'med',msg:'ok'},state:{turn:'p',winner:null}},
  {kind:'item',revision:2,actor:'e',index:0,result:{id:'med',msg:'ok'},state:{turn:'p',winner:null}}
 ]};let online=ctx,starts=0,sent=0,settingsOpen=false;const liveSettingsOpen=()=>settingsOpen;
 const itemCommitMs=()=>1500,discardStaleAmmoFx=()=>{},ammoItemNotice=(_s,_side,r)=>r.msg,wait=()=>Promise.resolve(),render=()=>{},holdItem=()=>{},closeHint=()=>{},animateItem=()=>{starts++},sound=()=>{},log=()=>{},validInspection=()=>true,ammoSnapshot=()=>({}),objectFx=()=>100,dropHeld=()=>{},speakPhone=()=>{},CHAR=[{name:'Gleb'}],ITEMS={med:{name:'Med'}};
 const playCharacterVoice=()=>voiceGate.set('character',true),clearShotNotice=()=>{},ammoSummary=()=>({revision:1}),currentChamber=()=>null;
 const net=async()=>{sent++;return{status:'matched'}},receiveOnline=()=>{},cleanAnim=()=>{},showOnlineWaiting=()=>{};
 s.stage=0;ctx.events.forEach(e=>e.state.stage=0);
 return{drain:()=>drainOnline(ctx),send:()=>sendOnlineAction('item',{index:0}),ctx,starts:()=>starts,sent:()=>sent,busy:()=>busy,setSettings:v=>settingsOpen=v}
`);
const online=makeOnline(voiceGate);
const draining=online.drain();await flush();assert(voiceGate.busy&&online.ctx.processing&&online.busy());assert.equal(online.starts(),1);assert.equal(online.ctx.applied,0);
await online.send();assert.equal(online.sent(),0,'no action request during a recording');
voiceGate.set('character',false);await flush();assert.equal(online.starts(),2);assert.equal(online.ctx.applied,1);assert(online.ctx.processing&&voiceGate.busy);
await online.send();assert.equal(online.sent(),0);
voiceGate.set('character',false);await draining;assert(!online.ctx.processing&&!online.busy());assert.equal(online.ctx.applied,2);await online.send();assert.equal(online.sent(),1);online.setSettings(true);await online.send();assert.equal(online.sent(),1,'settings do not send gameplay actions');
assert(source.includes('!busy&&!voiceGate.busy'));
assert(source.includes('delayAfterVoice(loadRound,ms)'));
assert(source.includes("runTransition('playerFall',()=>delayAfterVoice(finishResults))"));
assert(source.includes('await waitGameplay(duration)'));
console.log('PASS: all character recordings, phone greeting+answer, actual end gates, watchdog, mute/error/cancel, epoch isolation and actual online queue / send lock.');

// A temporary browser Russian voice for the new shout uses the same gate.
let utterance=null;
const synth={getVoices:()=>[{lang:'ru-RU',localService:true}],speak:u=>{utterance=u},cancel(){}};
const shout=createPhoneSpeaker(synth,on=>voiceGate.set('phone',on),text=>({text}),null);
shout.setVolume(.5);assert(shout.say('Славик, помоги!'));assert(voiceGate.busy&&utterance.text==='Славик, помоги!');
utterance.onend();assert(!voiceGate.busy);shout.setVolume(0);assert(!shout.say('Славик, помоги!')&&!voiceGate.busy);
console.log('PASS: Slavik shout respects volume and voice lock.');
