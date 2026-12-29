// Character voice cues are independent of game rules and never change match state.
const FILES=Object.freeze({
 entry:'vitya-entry.mp3',burger:'vitya-burger.mp3',chipmunk:'vitya-chipmunk.mp3',
 loss:'vitya-loss.mp3',win:'vitya-win.mp3',
 'alfredo-entry':'alfredo-entry.mp3','alfredo-gpu':'alfredo-gpu.mp3','alfredo-leyla':'alfredo-leyla.mp3','alfredo-slots':'alfredo-slots.mp3',
 'alfredo-loss':'alfredo-loss.mp3','alfredo-win':'alfredo-win.mp3','alfredo-damage':'alfredo-damage.mp3',
 'rostik-entry':'rostik-entry.mp3','rostik-cookie':'rostik-cookie.mp3','rostik-hookah':'rostik-hookah.mp3','rostik-doll':'rostik-doll.mp3',
 'rostik-hookah-2':'rostik-hookah-2.mp3','rostik-doll-2':'rostik-doll-2.mp3',
 'rostik-cuffs':'rostik-cuffs.mp3','rostik-cuffs-2':'rostik-cuffs-2.mp3',
 'rostik-win-2':'rostik-win-2.mp3','rostik-loss-2':'rostik-loss-2.mp3',
 'rostik-damage':'rostik-damage.mp3','rostik-loss':'rostik-loss.mp3','rostik-win':'rostik-win.mp3',
 'gleb-candy':'gleb-candy.mp3','gleb-beer-compote':'gleb-beer-compote.mp3','gleb-beer-pour':'gleb-beer-pour.mp3',
 'gleb-win':'gleb-win.mp3','gleb-med':'gleb-med.mp3','gleb-loss':'gleb-loss.mp3',
 'gleb-entry':'gleb-entry.mp3','gleb-emotion':'gleb-emotion.mp3',
 'gleb-rocket':'gleb-rocket.mp3',
 'gleb-rocket-2':'gleb-rocket-2.mp3',
 'gleb-bag':'gleb-bag.mp3',
 'gleb-bag-2':'gleb-bag-2.mp3',
 'gleb-candy-2':'gleb-candy-2.mp3',
 'gleb-cuffs':'gleb-cuffs.mp3',
 'gleb-cuffs-2':'gleb-cuffs-2.mp3',
 'gleb-loss-2':'gleb-loss-2.mp3',
 'gleb-win-2':'gleb-win-2.mp3',
 'gleb-helmet':'gleb-helmet.mp3',
 'gleb-helmet-2':'gleb-helmet-2.mp3',
 'gleb-med-2':'gleb-med-2.mp3','gleb-slavik':'gleb-slavik.mp3',

 'narek-duplicate-1':'narek-duplicate-1.mp3','narek-duplicate-2':'narek-duplicate-2.mp3',
 'story-door-rostik':'story-door-rostik.mp3','story-door-alfredo':'story-door-alfredo.mp3','story-door-narek':'story-door-narek.mp3','story-door-gleb':'story-door-gleb.mp3',
 'story-next-rostik':'story-next-rostik.mp3','story-next-alfredo':'story-next-alfredo.mp3','story-next-narek':'story-next-narek.mp3',
 'narek-fireball-1':'narek-fireball-1.mp3','narek-fireball-2':'narek-fireball-2.mp3','narek-sparky-1':'narek-sparky-1.mp3','narek-sparky-2':'narek-sparky-2.mp3','narek-icespirit-1':'narek-icespirit-1.mp3','narek-icespirit-2':'narek-icespirit-2.mp3','narek-elite-1':'narek-elite-1.mp3','narek-elite-2':'narek-elite-2.mp3','narek-entry':'narek-entry.mp3','narek-uga':'narek-uga.mp3',
 'narek-win':'narek-win.mp3',
 'narek-win-2':'narek-win-2.mp3','narek-loss-2':'narek-loss-2.mp3','narek-king':'narek-king.mp3','story-command':'story-command.mp3',
 'story-player-wake':'story-player-wake.mp3','story-player-hear':'story-player-hear.mp3',
 'story-dealer':'story-dealer.mp3','story-next-gleb':'story-next-gleb.mp3','story-finale-wake':'story-finale-wake.mp3'
});

export function vityaVoiceCue(state,event,side,id){
 if(!state)return null;
 const opponent=state.stage===0,local=!!state.online&&state.localChar===0;
 if(event==='entry')return opponent?'entry':null;
 if(event==='item')return ((side==='e'&&opponent)||(side==='p'&&local))&&(id==='burger'||id==='chipmunk')?id:null;
 if(event==='outcome'&&(state.winner==='p'||state.winner==='e')){
  // When both players choose Vitya, prioritise the visible opponent's result.
  if(opponent)return state.winner==='e'?'win':'loss';
  if(local)return state.winner==='p'?'win':'loss';
 }
 return null;
}

// The visible character takes precedence on entry/outcome; item and damage
// cues are attached to the authoritative actor (including either online seat).
export function alfredoVoiceCue(state,event,side,id,result){
 if(!state)return null;
 const opponent=state.stage===2,local=!!state.online&&state.localChar===2;
 if(event==='entry')return opponent?'alfredo-entry':null;
 const actorIsAlfredo=(side==='e'&&opponent)||(side==='p'&&local);
 if(event==='item')return actorIsAlfredo&&['leyla','slots','gpu'].includes(id)?'alfredo-'+id:null;
 if(event==='damage')return actorIsAlfredo&&result?.actor===side&&result?.target===(side==='e'?'p':'e')&&result.v===1&&result.loss>0&&!result.winner?'alfredo-damage':null;
 if(event==='outcome'&&['p','e'].includes(state.winner)){
  if(opponent)return state.winner==='e'?'alfredo-win':'alfredo-loss';
  if(local)return state.winner==='p'?'alfredo-win':'alfredo-loss';
 }
 return null;
}
const rostikVariant=(base,rng)=>rng()<.5?base:base+'-2';
export function rostikVoiceCue(state,event,side,id,result,rng=Math.random){
 if(!state)return null;
 const opponent=state.stage===1,local=!!state.online&&state.localChar===1;
 if(event==='entry')return opponent?'rostik-entry':null;
 const actorIsRostik=(side==='e'&&opponent)||(side==='p'&&local);
 // Cuffs are voiced by their target, never the character applying them.
 if(event==='item'&&id==='cuffs'&&((side==='p'&&opponent)||(side==='e'&&local)))return rostikVariant('rostik-cuffs',rng);
 if(event==='item'&&actorIsRostik){
  if(id==='vape')return 'rostik-phone';
  if(id==='cookie')return 'rostik-cookie';
  if(id==='hookah'||id==='doll')return rostikVariant('rostik-'+id,rng);
 }
 if(event==='damage')return actorIsRostik&&result?.actor===side&&result?.target===(side==='e'?'p':'e')&&result.v===1&&result.loss>0&&!result.winner?'rostik-damage':null;
 if(event==='outcome'&&['p','e'].includes(state.winner)){
  if(opponent)return rostikVariant(state.winner==='e'?'rostik-win':'rostik-loss',rng);
  if(local)return rostikVariant(state.winner==='p'?'rostik-win':'rostik-loss',rng);
 }
 return null;
}
// Gleb uses one randomly selected recording per confirmed item use or outcome.
const glebVariant=(base,rng)=>rng()<.5?base:base+'-2';
// The applause cue is triggered by the actual opponent reaction animation.
export function glebVoiceCue(state,event,side,id,result,rng=Math.random){
 if(!state)return null;
 const opponent=state.stage===4,local=!!state.online&&state.localChar===4;
 if(event==='entry')return opponent?'gleb-entry':null;
 const actorIsGleb=(side==='e'&&opponent)||(side==='p'&&local);
 if(event==='item'&&id==='cuffs'&&((side==='p'&&opponent)||(side==='e'&&local)))return glebVariant('gleb-cuffs',rng);
 if(event==='item'&&actorIsGleb){
  if(id==='beer')return rng()<.5?'gleb-beer-compote':'gleb-beer-pour';
  if(['candy','med','rocket','bag','helmet'].includes(id))return glebVariant('gleb-'+id,rng);
 }
 if(event==='emotion')return opponent&&side==='e'&&result?.actor==='e'&&result.target==='p'&&result.v===1&&result.loss>0&&!result.winner?'gleb-emotion':null;
 if(event==='outcome'&&['p','e'].includes(state.winner)){
  if(opponent)return glebVariant(state.winner==='e'?'gleb-win':'gleb-loss',rng);
  if(local)return glebVariant(state.winner==='p'?'gleb-win':'gleb-loss',rng);
 }
 return null;
}
// Narek's voice follows the visible opponent or the matching online seat.
export function narekVoiceCue(state,event,side,id,rng=Math.random){
 if(!state)return null;
 const opponent=state.stage===3,local=!!state.online&&state.localChar===3;
 if(event==='entry')return opponent?'narek-entry':null;
 const actorIsNarek=(side==='e'&&opponent)||(side==='p'&&local);
 if(event==='item'){if(!actorIsNarek)return null;if(['fireball','sparky','iceSpirit','elite','duplicate'].includes(id))return 'narek-'+id.toLowerCase()+'-'+(rng()<.5?'1':'2');return {uga:'narek-uga',king:'narek-king'}[id]||null;}
 if(event==='outcome'&&['p','e'].includes(state.winner)){
  if(opponent)return state.winner==='e'?(rng()<.5?'narek-win':'narek-win-2'):'narek-loss-2';
  if(local)return state.winner==='p'?(rng()<.5?'narek-win':'narek-win-2'):'narek-loss-2';
 }
 return null;
}
export function characterVoiceCue(state,event,side,id,result,rng=Math.random){
 if(event==='outcome'&&state?.stage===1)return rostikVoiceCue(state,event,side,id,result,rng);
 if(event==='outcome'&&state?.stage===2)return alfredoVoiceCue(state,event,side,id,result);
 if(event==='outcome'&&state?.stage===3)return narekVoiceCue(state,event,side,id,rng);
 if(event==='outcome'&&state?.stage===4)return glebVoiceCue(state,event,side,id,result,rng);
 return vityaVoiceCue(state,event,side,id,result)||alfredoVoiceCue(state,event,side,id,result)||rostikVoiceCue(state,event,side,id,result,rng)||glebVoiceCue(state,event,side,id,result,rng)||narekVoiceCue(state,event,side,id,rng);
}

// Shared playback lock: pending speech (including a phone dialogue) blocks
// progression until every source finishes. No lock is held for muted audio.
export function createVoiceGate(){
 const sources=new Set(),waiters=new Set();
 return {
  get busy(){return sources.size>0},
  set(source,playing){
   if(playing)sources.add(source);else sources.delete(source);
   if(!sources.size){for(const resolve of waiters)resolve();waiters.clear()}
  },
  async wait(){while(sources.size)await new Promise(resolve=>waiters.add(resolve))}
 };
}
// A stalled media request must never leave a turn permanently locked.
export const VOICE_WATCHDOG_MS=12000;

// Keep speech much clearer than the soundtrack without changing the saved volume.
export function voiceMusicVolume(master,music,speaking){
 return Math.max(0,Math.min(1,master*music*(speaking ? .25 : 1)));
}

export function createVoicePlayer(makeAudio=url=>new Audio(url),onSpeaking=()=>{}){
 const clips={},clipKeys=new WeakMap();
 let active=null,volume=1,clipGain=1,terminalPlayed=false,speaking=false,serial=0,timer=null;
 function setSpeaking(next){if(speaking!==next){speaking=next;onSpeaking(next)}}
 function halt(restore=true){
  ++serial;if(timer!==null){clearTimeout(timer);timer=null}
  const previous=active;active=null;clipGain=1;
  if(previous){try{previous.pause();previous.currentTime=0;}catch{}}
  if(restore)setSpeaking(false);
 }
 for(const [key,file] of Object.entries(FILES)){
  try{
   const a=makeAudio('./assets/'+file+'?v=7.5.35');a.preload='auto';clips[key]=a;clipKeys.set(a,key);
   const finish=()=>{if(active===a){++serial;if(timer!==null){clearTimeout(timer);timer=null}active=null;setSpeaking(false)}};
   a.addEventListener('ended',finish);
   a.addEventListener('error',finish);
   a.addEventListener('pause',()=>{if(a.paused)finish()});
  }catch{}
 }
 return {
  setVolume(value){
   volume=Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;
   for(const a of Object.values(clips))a.volume=a===active?volume*clipGain:volume;
   if(volume===0)halt();
  },
  setGain(value){clipGain=Math.max(0,Math.min(1,Number(value)||0));if(active)active.volume=volume*clipGain},
  play(key,opts={}){
   const a=Object.hasOwn(clips,key)?clips[key]:null;
   if(!a||terminalPlayed)return false;
   if(['win','loss','alfredo-win','alfredo-loss','rostik-win','rostik-loss','rostik-win-2','rostik-loss-2','gleb-win','gleb-loss','gleb-win-2','gleb-loss-2','narek-win','narek-win-2','narek-loss-2'].includes(key))terminalPlayed=true;
   halt(volume===0);
   if(volume===0)return false;
   active=a;clipGain=Math.max(0,Math.min(1,opts.gain??1));const attempt=serial;
   const failed=()=>{if(active===a&&serial===attempt)halt()};
   setSpeaking(true);timer=setTimeout(failed,VOICE_WATCHDOG_MS);
   try{a.currentTime=0;a.volume=volume*clipGain;const promise=a.play();if(promise)promise.catch(failed);}catch{failed();return false;}
   return true;
  },
  speechFrame(){return active&&!active.paused?{key:clipKeys.get(active),time:active.currentTime}:null},
  stop(){halt()},
  reset(){halt();terminalPlayed=false;}
 };
}

// The caller never guesses a round. A remote inspection never exposes the
// rival's private result, even if an unexpected payload contains reveal data.
export function phoneCallText(side,result){
 if(result?.id!=='vape')return '';
 if(side!=='p')return 'Связь установлена. Ответ получен.';
 const pos=result.positions?.[0],v=result.reveals?.[0];
 return Number.isInteger(pos)&&pos>=1&&pos<=8&&(v===0||v===1)
  ? 'Патрон номер '+pos+'. '+(v===1?'Боевой.':'Холостой.')
  : 'Не удалось получить ответ.';
}
// A recorded original fictional caller. Only a strictly validated caption maps to a clip.
export function phoneClip(text){
 const m=/^Патрон номер ([1-8])\. (Боевой|Холостой)\.$/.exec(text);
 if(m)return 'phone-'+m[1]+'-'+(m[2]==='Боевой'?1:0)+'.mp3';
 if(text==='Связь установлена. Ответ получен.')return 'phone-remote.mp3';
 if(text==='Не удалось получить ответ.')return 'phone-unavailable.mp3';
 return null;
}
// Allow enough animation time for either recorded greeting before the reply and throw.
export const ROSTIK_PHONE_INTRO_MS=4000;
export function createPhoneSpeaker(api=globalThis.speechSynthesis,onSpeaking=()=>{},makeUtterance=text=>new SpeechSynthesisUtterance(text),makeAudio=typeof globalThis.Audio==='function'?url=>new Audio(url):null,rng=Math.random){
 let active=null,volume=1,timer=null,speaking=false,serial=0;
 const clips=new Map();
 function setSpeaking(v){if(speaking!==v){speaking=v;onSpeaking(v)}}
 function reset(restore=true){
  ++serial;if(timer!==null){clearTimeout(timer);timer=null}
  const prev=active;active=null;
  if(prev)try{if(prev.audio){prev.audio.pause();prev.audio.currentTime=0}else api?.cancel()}catch{}
  if(restore)setSpeaking(false);
 }
 function systemSpeak(text){
  if(!api||!text||volume===0)return false;
  try{
   const u=makeUtterance(text),voices=api.getVoices?.()||[];
   const russian=voices.filter(v=>/^ru(?:[-_]|$)/i.test(v.lang));
   const voice=russian.find(v=>v.localService)||russian[0];
   if(voices.length&&!voice)return false;
   if(voice)u.voice=voice;u.lang='ru-RU';u.rate=1.04;u.pitch=.33;u.volume=volume;
   const a=active={u};const finish=()=>{if(active===a)reset()};
   u.onstart=()=>{if(active===a)setSpeaking(true)};u.onend=finish;u.onerror=finish;
   setSpeaking(true);timer=setTimeout(finish,VOICE_WATCHDOG_MS);api.speak(u);return true;
  }catch{reset();return false}
 }
 if(makeAudio){
  const files=['phone-remote.mp3','phone-unavailable.mp3','rostik-phone.mp3','rostik-phone-2.mp3'];
  for(let n=1;n<=8;n++)for(const type of [0,1])files.push('phone-'+n+'-'+type+'.mp3');
  for(const file of files)try{const a=makeAudio('./assets/'+file+(file.startsWith('rostik-phone')?'?v=7.5.23':'?v=7.4.18'));a.preload='auto';clips.set(file,a)}catch{}
 }
 function playAnswer(text,file){
   const audio=clips.get(file);
   if(!audio){const ok=systemSpeak(text);if(!ok)reset();return ok}
   const started=Date.now(),a=active={audio},token=serial;
   function finish(){if(active===a&&serial===token)reset()}
   function failed(){if(active!==a||serial!==token)return;reset(false);if(Date.now()-started>=350||!systemSpeak(text))reset()}
   audio.onended=finish;audio.onerror=failed;
   setSpeaking(true);timer=setTimeout(finish,VOICE_WATCHDOG_MS);
   try{audio.currentTime=0;audio.volume=volume;const promise=audio.play();if(promise)promise.catch(failed);return true}catch{failed();return !!active}
 }
 return {
  setVolume(v){volume=Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;if(active?.audio)active.audio.volume=volume;if(volume===0)reset()},
  play(text,withIntro=false){
   reset();const file=phoneClip(text);if(!file||volume===0)return false;
   const audio=withIntro?(clips.get(rostikVariant('rostik-phone',rng)+'.mp3')||clips.get('rostik-phone.mp3')||clips.get('rostik-phone-2.mp3')):null;
   if(!audio)return playAnswer(text,file);
   const a=active={audio},token=serial;
   const next=()=>{if(active!==a||serial!==token)return;reset(false);playAnswer(text,file)};
   audio.onended=next;audio.onerror=next;
   setSpeaking(true);timer=setTimeout(next,VOICE_WATCHDOG_MS);
   try{audio.currentTime=0;audio.volume=volume;const promise=audio.play();if(promise)promise.catch(next);return true}catch{next();return !!active}
  },
  say(text){reset();return systemSpeak(text)},
  reset
 };
}
