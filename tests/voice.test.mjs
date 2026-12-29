import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createVoicePlayer,vityaVoiceCue as cue,voiceMusicVolume,phoneCallText,createPhoneSpeaker,phoneClip,alfredoVoiceCue,characterVoiceCue,rostikVoiceCue,ROSTIK_PHONE_INTRO_MS,glebVoiceCue,narekVoiceCue} from '../voice.mjs';
for(const [state,side] of [[{stage:0},'e'],[{stage:1,online:true,localChar:0},'p']]){
 for(const item of ['burger','chipmunk'])assert.equal(cue(state,'item',side,item),item);
 assert.equal(cue(state,'item',side,'lens'),null);
 assert.equal(cue(state,'item',side==='p'?'e':'p','burger'),null);
 assert.equal(cue({...state,winner:side},'outcome'),'win');
 assert.equal(cue({...state,winner:side==='p'?'e':'p'},'outcome'),'loss');
}
assert.equal(cue({stage:0},'entry'),'entry');
for(let stage=1;stage<5;stage++){
 assert.equal(cue({stage},'entry'),null);
 assert.equal(cue({stage},'item','e','burger'),null);
 assert.equal(cue({stage,winner:'p'},'outcome'),null);
}
assert.equal(cue({stage:0,online:true,localChar:0,winner:'p'},'outcome'),'loss');
const clips=[],speaking=[];
let rejectNext=false;
const player=createVoicePlayer(url=>{
 const file=url.split('?')[0];assert(fs.statSync(new URL('../'+file,import.meta.url)).size>1000);
 const handlers={};
 const audio={url,plays:0,pauses:0,volume:0,currentTime:0,paused:true,
  addEventListener(type,fn){(handlers[type]??=[]).push(fn)},
  emit(type){for(const fn of handlers[type]||[])fn()},
  play(){this.plays++;this.paused=false;if(rejectNext){rejectNext=false;return Promise.reject(Error('Blocked audio'))}return Promise.resolve()},
  pause(){this.pauses++;this.paused=true;this.emit('pause')}
 };
 clips.push(audio);return audio;
},value=>speaking.push(value));
assert.equal(clips.length,75);
player.setVolume(.85*.8);
assert(clips.every(a=>Math.abs(a.volume-.68)<1e-10));
assert(player.play('entry'));assert.deepEqual(speaking,[true]);
assert(player.play('burger'));assert.equal(clips[0].pauses,1);assert.deepEqual(speaking,[true]);
clips[0].emit('ended');assert.deepEqual(speaking,[true]); // Old clip must not release the duck.
assert(player.play('loss'));assert.equal(clips[1].pauses,1);
assert.equal(player.play('win'),false);assert.equal(player.play('chipmunk'),false);
clips[3].emit('ended');assert.deepEqual(speaking,[true,false]);
player.reset();player.setVolume(0);assert.equal(player.play('burger'),false);assert.deepEqual(speaking,[true,false]);
player.setVolume(.5);assert(player.play('chipmunk'));assert.equal(clips[2].volume,.5);
assert(!player.play('invalid'));assert(!player.play('toString'));
player.setVolume(0);assert.deepEqual(speaking,[true,false,true,false]); // Mute restores music.
player.setVolume(.5);assert(player.play('entry'));clips[0].emit('error');assert.equal(speaking.at(-1),false);
assert(player.play('entry'));player.reset();assert.equal(speaking.at(-1),false);
rejectNext=true;assert(player.play('burger'));await Promise.resolve();assert.equal(speaking.at(-1),false);
assert(player.play('chipmunk'));clips[2].pause();assert.equal(speaking.at(-1),false);
assert.equal(voiceMusicVolume(.85,.5,false),.425);
assert.equal(voiceMusicVolume(.85,.5,true),.10625);
assert.equal(voiceMusicVolume(.85,0,true),0);
assert.equal(voiceMusicVolume(0,.5,false),0);
const code=fs.readFileSync(new URL('../game.mjs',import.meta.url),'utf8');
assert.match(code,/voices:\.80/);
assert.match(code,/\['voices','Реплики','Голос персонажей'\]/);
assert.match(code,/transitionAnim===a\)playCharacterVoice\('entry'\)/);
assert.match(code,/objectFx\('e',r\);playCharacterVoice\('item','e',r.id\)/);
assert.match(code,/s=ev.state;discardStaleAmmoFx\(\);[^\n]*playCharacterVoice\('item',side,r.id\)/);
assert.match(code,/function finish\(\).*playCharacterVoice\('outcome'\)/);
assert.match(code,/if\(r.winner\)\{[^\n]*playSeatCharacter\('outcome','e'\)[^\n]*playSeatCharacter\('outcome','p'\)/);
// Result screen keeps the session alive for rematch and preserves the outcome voice.
const resultBlock=code.slice(code.indexOf('function onlineResult(ctx)'),code.indexOf('function showOnlineWaiting'));
assert.match(resultBlock,/opponentFallen=won;playerFallen=!won/);
assert(!/leaveOnline\(true\)|clearOnlineSession\(\)|voices\.reset\(\)/.test(resultBlock));
assert.match(code,/const voices=createVoicePlayer\(undefined,speaking=>\{.*musicDucked=characterSpeaking\|\|phoneSpeaking;applyMusicLevel\(\)\}/);
assert.match(code,/playlist.setVolume\(musicLevel\(\)\)/);
assert.match(code,/playlist.play\(\)/);
console.log('PASS: ducking and restoration including mute, rejected playback, errors and reset; Vitya cues, valid events, online sides, outcomes, priority, volume, reset, all 5 audio assets and integration.');

for(let pos=1;pos<=8;pos++)for(let v of [0,1]){
 const r={id:'vape',positions:[pos],reveals:[v]};
 assert.equal(phoneCallText('p',r),'Патрон номер '+pos+'. '+(v?'Боевой.':'Холостой.'));
 assert.equal(phoneCallText('e',r),'Связь установлена. Ответ получен.');
}
assert.equal(phoneCallText('p',{id:'vape',positions:[],reveals:[]}),'Не удалось получить ответ.');
let spoken=null,cancelled=0,speechStates=[];
const api={getVoices:()=>[{lang:'ru-RU',localService:true}],speak(u){spoken=u;u.onstart()},cancel(){cancelled++}};
const phone=createPhoneSpeaker(api,v=>speechStates.push(v),text=>({text}));
phone.setVolume(.6);assert(phone.play(phoneCallText('p',{id:'vape',positions:[3],reveals:[1]})));
assert.equal(spoken.text,'Патрон номер 3. Боевой.');assert.equal(spoken.lang,'ru-RU');assert.equal(spoken.volume,.6);assert.deepEqual(speechStates,[true]);
spoken.onend();assert.deepEqual(speechStates,[true,false]);assert.equal(cancelled,1);
phone.setVolume(0);assert(!phone.play('text'));phone.reset();
assert.match(code,/speakPhone\(side,r\)/);assert.match(code,/sound\(r.id==='vape'\?'phone':'item'\)/);
assert(fs.statSync(new URL('../assets/phone-ring.wav',import.meta.url)).size>1000);
console.log('PASS: all 16 private phone lines, opponent redaction, speech volume and ducking lifecycle.');

const recs=[],recStates=[];let introRoll=0;
const recorded=createPhoneSpeaker(api,v=>recStates.push(v),text=>({text}),url=>{
 const file=url.split('?')[0];assert(fs.statSync(new URL('../'+file,import.meta.url)).size>1000);
 const a={url,paused:true,volume:0,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};recs.push(a);return a;
},()=>introRoll);
assert.equal(recs.length,20);
recorded.setVolume(.57);
for(let pos=1;pos<=8;pos++)for(let v of [0,1]){
 const r={id:'vape',positions:[pos],reveals:[v]};
 const text=phoneCallText('p',r);assert.equal(phoneClip(text),'phone-'+pos+'-'+v+'.mp3');
 assert(recorded.play(text));const a=recs.find(a=>!a.paused);assert(a.url.includes('/phone-'+pos+'-'+v+'.mp3'));assert.equal(a.volume,.57);a.onended();assert.equal(recStates.at(-1),false);
 assert.equal(phoneClip(phoneCallText('e',r)),'phone-remote.mp3');
}
assert(recorded.play(phoneCallText('e',{id:'vape',positions:[8],reveals:[1]})));assert(recs.find(a=>!a.paused).url.includes('phone-remote.mp3'));
recorded.setVolume(0);assert(recs.every(a=>a.paused));assert.equal(recStates.at(-1),false);assert.equal(phoneClip('Патрон номер 9. Боевой.'),null);
console.log('PASS: all 16 recorded hints map to validated number/type; opponent receives only neutral clip; 20 files, mute and ducking.');

// Alfredo: each file maps exactly to a validated event, never to a blank or absorbed shot.
const af={stage:2};
assert.equal(alfredoVoiceCue(af,'entry'),'alfredo-entry');
assert.equal(alfredoVoiceCue({...af,winner:'p'},'outcome'),'alfredo-loss');
assert.equal(alfredoVoiceCue({...af,winner:'e'},'outcome'),'alfredo-win');
assert.equal(alfredoVoiceCue(af,'item','e','leyla'),'alfredo-leyla');
assert.equal(alfredoVoiceCue(af,'item','e','slots'),'alfredo-slots');
assert.equal(alfredoVoiceCue(af,'item','p','leyla'),null);
assert.equal(alfredoVoiceCue(af,'item','e','gpu'),'alfredo-gpu');
assert.equal(alfredoVoiceCue(af,'item','p','gpu'),null);
const hit={actor:'e',target:'p',v:1,loss:1,winner:null};
assert.equal(alfredoVoiceCue(af,'damage','e',null,hit),'alfredo-damage');
for(const r of [{...hit,v:0,loss:0},{...hit,loss:0},{...hit,target:'e'},{...hit,winner:'e'}])assert.equal(alfredoVoiceCue(af,'damage','e',null,r),null);
const onlineAf={stage:0,online:true,localChar:2};
assert.equal(alfredoVoiceCue(onlineAf,'item','p','leyla'),'alfredo-leyla');
assert.equal(characterVoiceCue(onlineAf,'item','p','gpu'),'alfredo-gpu');
assert.equal(alfredoVoiceCue(onlineAf,'damage','p',null,{...hit,actor:'p',target:'e'}),'alfredo-damage');
assert.equal(characterVoiceCue({...onlineAf,winner:'p'},'outcome'),'loss');
assert.equal(characterVoiceCue({stage:2,online:true,localChar:0,winner:'p'},'outcome'),'alfredo-loss');
player.reset();player.setVolume(.5);assert(player.play('alfredo-damage'));assert(player.play('alfredo-win'));assert(!player.play('alfredo-damage'));assert(!player.play('loss'));
player.reset();
assert.match(code,/playCharacterVoice\('damage',a,null,r\)/);
assert.match(code,/playCharacterVoice\('damage',side,null,r\)/);
console.log('PASS: seven Alfredo recordings, item/entry/outcome routing, actual damage, local/remote online seats, outcome voice priority and ducking.');

const ro={stage:1};
const localRo={stage:2,online:true,localChar:1};
assert.equal(characterVoiceCue(ro,'entry'),'rostik-entry');
assert.equal(rostikVoiceCue(localRo,'entry'),null);
for(const file of ['alfredo-gpu.mp3','rostik-entry.mp3'])assert(fs.statSync(new URL('../assets/'+file,import.meta.url)).size>1000);
for(const [state,side] of [[ro,'e'],[localRo,'p']]){
 for(const [item,key] of [['cookie','rostik-cookie'],['hookah','rostik-hookah'],['doll','rostik-doll'],['vape','rostik-phone']]){
  assert.equal(rostikVoiceCue(state,'item',side,item,null,()=>0),key);
  assert.equal(characterVoiceCue(state,'item',side,item,null,()=>0),key);
  assert.equal(rostikVoiceCue(state,'item',side==='p'?'e':'p',item),null);
 }
 const shot={actor:side,target:side==='p'?'e':'p',v:1,loss:1};
 assert.equal(rostikVoiceCue(state,'damage',side,null,shot),'rostik-damage');
 for(const r of [{...shot,v:0,loss:0},{...shot,loss:0},{...shot,target:side},{...shot,winner:side}])assert.equal(rostikVoiceCue(state,'damage',side,null,r),null);
 assert.equal(rostikVoiceCue({...state,winner:side},'outcome',null,null,null,()=>0),'rostik-win');
 assert.equal(rostikVoiceCue({...state,winner:side==='p'?'e':'p'},'outcome',null,null,null,()=>0),'rostik-loss');
}
assert.equal(characterVoiceCue({stage:1,online:true,localChar:0,winner:'p'},'outcome',null,null,null,()=>0),'rostik-loss');
assert.equal(characterVoiceCue({stage:0,online:true,localChar:1,winner:'p'},'outcome'),'loss');
player.reset();player.setVolume(.5);assert(player.play('rostik-damage'));assert(player.play('rostik-win'));assert(!player.play('rostik-loss'));player.reset();
recorded.setVolume(.6);
const hint='Патрон номер 4. Холостой.';
const intro=recs.find(a=>a.url.includes('rostik-phone.mp3')),answer=recs.find(a=>a.url.includes('phone-4-0.mp3'));
assert(recorded.play(hint,true));
assert(!intro.paused&&answer.paused);assert.equal(recStates.at(-1),true);
const before=recStates.length;intro.onended();assert(intro.paused&&!answer.paused);
assert.equal(recStates.length,before,'music stays ducked between lines');
answer.onended();assert(recStates.at(-1)===false);
assert(recorded.play('Связь установлена. Ответ получен.',true));intro.onended();
assert(recs.find(a=>!a.paused).url.includes('phone-remote.mp3'));recorded.reset();
assert(recorded.play(hint,true));const stale=intro.onended;recorded.reset();stale();assert(recs.every(a=>a.paused));
assert(ROSTIK_PHONE_INTRO_MS>=3700);
const intro2=recs.find(a=>a.url.includes('rostik-phone-2.mp3'));
introRoll=.9;assert(recorded.play(hint,true));assert(!intro2.paused&&intro.paused&&answer.paused);
const secondBefore=recStates.length;intro2.onended();assert(!answer.paused&&intro2.paused);
assert.equal(recStates.length,secondBefore);answer.onended();assert.equal(recStates.at(-1),false);
introRoll=0;
for(const [state,side] of [[ro,'e'],[localRo,'p']]){
 const opposing=side==='p'?'e':'p';
 for(const [event,actor,id,base,extra] of [
  ['item',side,'hookah','rostik-hookah',{}],['item',side,'doll','rostik-doll',{}],
  ['item',opposing,'cuffs','rostik-cuffs',{}],['outcome',null,null,'rostik-win',{winner:side}],
  ['outcome',null,null,'rostik-loss',{winner:opposing}]
 ]){
  const tally={};
  for(let i=0;i<1000;i++){const select=event==='outcome'&&side==='p'?rostikVoiceCue:characterVoiceCue;const key=select({...state,...extra},event,actor,id,null,()=>(i+.5)/1000);tally[key]=(tally[key]||0)+1}
  assert.deepEqual(tally,{[base]:500,[base+'-2']:500});
 }
 assert.equal(characterVoiceCue(state,'item',side,'cuffs',null,()=>0),null);
}
for(const key of ['rostik-win-2','rostik-loss-2']){
 player.reset();assert(player.play(key));assert(!player.play('rostik-damage'));player.reset();
}
assert.equal(rostikVoiceCue({stage:0},'item','p','cuffs'),null);
console.log('PASS: all new Rostik variants, exact 50/50 selection, cuff recipient, alternative phone greeting then private answer, terminal lock.');
assert.match(code,/phoneSpeaker\.play\(phoneCallText\(side,r\),!!phoneIntroOffset\(side\)\)/);
console.log('PASS: eight Rostik cues, actual damage, outcome priority, sequential phone greeting and private response, continuous ducking, cancellation.');

// Gleb: two independently eligible beer variants, character ownership, actual applause.
const gb={stage:4},localGb={stage:2,online:true,localChar:4};
assert.equal(glebVoiceCue(gb,'entry'),'gleb-entry');
assert.equal(glebVoiceCue(localGb,'entry'),null);
for(const [state,side] of [[gb,'e'],[localGb,'p']]){
 for(const item of ['candy','med','rocket','bag','helmet']){
  assert.equal(glebVoiceCue(state,'item',side,item,null,()=>0),'gleb-'+item);
  assert.equal(characterVoiceCue(state,'item',side,item,null,()=>0.5),'gleb-'+item+'-2');
  let variants={['gleb-'+item]:0,['gleb-'+item+'-2']:0};for(let n=0;n<100;n++)variants[characterVoiceCue(state,'item',side,item,null,()=>(n+.5)/100)]++;
  assert.deepEqual(Object.values(variants),[50,50]);
  assert.equal(glebVoiceCue(state,'item',side==='e'?'p':'e',item),null);
 }
 let counts={'gleb-beer-compote':0,'gleb-beer-pour':0};
 for(let i=0;i<1000;i++)counts[characterVoiceCue(state,'item',side,'beer',null,()=>(i+.5)/1000)]++;
 assert.deepEqual(counts,{'gleb-beer-compote':500,'gleb-beer-pour':500});
 assert.equal(glebVoiceCue(state,'item',side==='e'?'p':'e','beer'),null);
 assert.equal(glebVoiceCue({...state,winner:side},'outcome',null,null,null,()=>0),'gleb-win');
 assert.equal(glebVoiceCue({...state,winner:side},'outcome',null,null,null,()=>.5),'gleb-win-2');
 assert.equal(glebVoiceCue({...state,winner:side==='e'?'p':'e'},'outcome',null,null,null,()=>0),'gleb-loss');
 assert.equal(glebVoiceCue({...state,winner:side==='e'?'p':'e'},'outcome',null,null,null,()=>.5),'gleb-loss-2');
 const cuffing=side==='p'?'e':'p';assert.equal(glebVoiceCue(state,'item',cuffing,'cuffs',null,()=>0),'gleb-cuffs');assert.equal(characterVoiceCue(state,'item',cuffing,'cuffs',null,()=>.5),'gleb-cuffs-2');
 assert.equal(glebVoiceCue(state,'item',side,'cuffs',null,()=>0),null);
}
assert.equal(characterVoiceCue({stage:4,online:true,localChar:0,winner:'p'},'outcome',null,null,null,()=>0),'gleb-loss');
assert.equal(characterVoiceCue({stage:4,online:true,localChar:4,winner:'e'},'outcome',null,null,null,()=>0),'gleb-win');
assert.equal(characterVoiceCue({stage:0,online:true,localChar:4,winner:'e'},'outcome'),'win');
const gHit={actor:'e',target:'p',v:1,loss:1};
assert.equal(glebVoiceCue(gb,'emotion','e',null,gHit),'gleb-emotion');
for(const r of [{...gHit,v:0,loss:0},{...gHit,loss:0},{...gHit,target:'e'},{...gHit,actor:'p'},{...gHit,winner:'e'}])assert.equal(glebVoiceCue(gb,'emotion','e',null,r),null);
assert.equal(glebVoiceCue(gb,'damage','e',null,gHit),null);
assert.equal(glebVoiceCue({stage:3},'emotion','e',null,gHit),null);
player.reset();player.setVolume(.5);assert(player.play('gleb-emotion'));assert(player.play('gleb-loss'));assert(!player.play('gleb-win'));assert(!player.play('gleb-med'));player.reset();
assert.match(code,/if\(ms>0\)playCharacterVoice\('emotion','e',null,r\)/);
assert.match(code,/if\(ms\)playCharacterVoice\('emotion','e',null,r\);[^\n]*playSeatCharacter\('emotion','p',r\);await waitGameplay/);
for(const term of ['gleb-win-2','gleb-loss-2']){player.reset();assert(player.play(term));assert(!player.play('gleb-rocket'));assert(!player.play('gleb-win'));}player.reset();
console.log('PASS: 20 Gleb recordings; equal variant probabilities, item ownership, cuff recipients, and alternate terminal locks.');

// Narek: confirmed Uga use and the actual outcome, regardless of online seat.
const na={stage:3},localNa={stage:4,online:true,localChar:3};
assert.equal(narekVoiceCue(na,'entry'),'narek-entry');
assert.equal(characterVoiceCue(na,'entry'),'narek-entry');
assert.equal(narekVoiceCue(localNa,'entry'),null);
for(const [state,side] of [[na,'e'],[localNa,'p']]){
 assert.equal(narekVoiceCue(state,'item',side,'uga'),'narek-uga');
 assert.equal(characterVoiceCue(state,'item',side,'uga'),'narek-uga');
 assert.equal(narekVoiceCue(state,'item',side==='e'?'p':'e','uga'),null);
 assert.equal(narekVoiceCue(state,'item',side,'med'),null);
 assert.equal(narekVoiceCue({...state,winner:side},'outcome',null,null,()=>0),'narek-win');
 assert.equal(narekVoiceCue({...state,winner:side==='e'?'p':'e'},'outcome',null,null,()=>0),'narek-loss-2');
}
assert.equal(characterVoiceCue({stage:3,online:true,localChar:0,winner:'p'},'outcome',null,null,null,()=>0),'narek-loss-2');
assert.equal(characterVoiceCue({stage:3,online:true,localChar:3,winner:'e'},'outcome',null,null,null,()=>0),'narek-win');
assert.equal(characterVoiceCue({stage:4,online:true,localChar:3,winner:'e'},'outcome',null,null,null,()=>0),'gleb-win');
assert.equal(characterVoiceCue({stage:0,online:true,localChar:3,winner:'p'},'outcome'),'loss');
assert.equal(characterVoiceCue({stage:2},'item','e','uga'),null);
player.reset();player.setVolume(.5);assert(player.play('narek-entry'));assert(player.play('narek-uga'));assert(player.play('narek-loss-2'));assert(!player.play('narek-win'));assert(!player.play('narek-uga'));player.reset();
console.log('PASS: all four Narek recordings; Uga, entry, actual match outcomes, local/remote seats and terminal priority.');

for(const [state,side] of [[na,'e'],[localNa,'p']]){
 assert.equal(characterVoiceCue(state,'item',side,'king'),'narek-king');
 assert.equal(narekVoiceCue({...state,winner:side},'outcome',null,null,()=>.49999),'narek-win');
 assert.equal(narekVoiceCue({...state,winner:side},'outcome',null,null,()=>.5),'narek-win-2');
 for(const n of [0,.49999,.5,.9999])assert.equal(narekVoiceCue({...state,winner:side==='e'?'p':'e'},'outcome',null,null,()=>n),'narek-loss-2');
}
for(const key of ['narek-win-2','narek-loss-2']){player.reset();assert(player.play(key));assert(!player.play('narek-king'))}
player.reset();assert(!player.play('narek-loss'));assert(!fs.existsSync(new URL('../assets/narek-loss.mp3',import.meta.url)));
for(const cue of ['story-dealer','story-next-gleb','story-finale-wake','story-command','story-player-wake','story-player-hear','gleb-slavik']){player.reset();assert(player.play(cue));assert.equal(speaking.at(-1),true);player.stop();assert.equal(speaking.at(-1),false)}
for(const name of ['narek-win-2','narek-loss-2','narek-king','story-command'])assert(fs.statSync(new URL('../assets/'+name+'.mp3',import.meta.url)).size>1000);
console.log('PASS: Narek king, winning alternatives and one retained loss line, command speech clip, terminal gating.');

// Entry and outcome cues are attached to either seat, even mirror matches.
const seatSrc=code.slice(code.indexOf('function seatCharacterCue('),code.indexOf('function playSeatCharacter('));
const seatCue=new Function('CHAR','other','characterVoiceCue',seatSrc+';return seatCharacterCue')([{}, {}, {}, {}, {}],v=>v==='p'?'e':'p',characterVoiceCue);
for(let p=0;p<5;p++)for(let e=0;e<5;e++)for(const winner of ['p','e']){
 const state={online:true,localChar:p,stage:e,winner};
 for(const side of ['p','e']){
  const prefix=['','rostik-','alfredo-','narek-','gleb-'][side==='p'?p:e];
  assert.equal(seatCue(state,'entry',side,null,()=>0),prefix+'entry');
  assert.equal(seatCue(state,'outcome',side,null,()=>0),prefix+(side===winner?'win':prefix==='narek-'?'loss-2':'loss'));
 }
}
console.log('PASS: both online seat entry and outcome cues for all 25 character pairs.');

for(const id of ["fireball","sparky","iceSpirit","elite","duplicate"]){for(const side of ["p","e"]){const state={stage:3,online:true,localChar:3};for(const [rng,i] of [[()=>.49,1],[()=>.5,2]]){const key="narek-"+id.toLowerCase()+"-"+i;assert.equal(narekVoiceCue(state,"item",side,id,rng),key);assert(fs.statSync(new URL("../assets/"+key+".mp3",import.meta.url)).size>1000)}}}

player.reset();player.setVolume(.6);assert(player.play('story-door-rostik',{gain:.3}));const door=clips.find(a=>a.url.includes('story-door-rostik.mp3'));assert(Math.abs(door.volume-.18)<1e-10);player.setGain(.8);assert(Math.abs(door.volume-.48)<1e-10);player.setVolume(.5);assert(Math.abs(door.volume-.4)<1e-10);player.reset();assert(player.play('narek-duplicate-1'));assert.equal(clips.find(a=>a.url.includes('narek-duplicate-1.mp3')).volume,.5);player.reset();
