// Character voice cues are independent of game rules and never change match state.
const FILES=Object.freeze({
 entry:'vitya-entry.mp3',burger:'vitya-burger.mp3',chipmunk:'vitya-chipmunk.mp3',
 loss:'vitya-loss.mp3',win:'vitya-win.mp3'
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

export function createVoicePlayer(makeAudio=url=>new Audio(url)){
 const clips={};
 for(const [key,file] of Object.entries(FILES)){
  try{const a=makeAudio('./assets/'+file+'?v=7.4.12');a.preload='auto';clips[key]=a;}catch{}
 }
 let active=null,volume=1,terminalPlayed=false;
 function halt(){if(active){try{active.pause();active.currentTime=0;}catch{}active=null;}}
 return {
  setVolume(value){volume=Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;for(const a of Object.values(clips))a.volume=volume;},
  play(key){
   const a=Object.hasOwn(clips,key)?clips[key]:null;
   if(!a||terminalPlayed)return false;
   if(key==='win'||key==='loss')terminalPlayed=true;
   halt();
   if(volume===0)return false;
   active=a;
   try{a.currentTime=0;a.volume=volume;const promise=a.play();if(promise)promise.catch(()=>{});}catch{return false;}
   return true;
  },
  reset(){halt();terminalPlayed=false;}
 };
}
