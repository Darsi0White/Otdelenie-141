// One streaming audio element for every screen: no overlapping tracks, no
// full-file WebAudio decoding and no forced resume when the user has paused.
export const TRACKS=Object.freeze([
 {title:'Drenchrome — Matryoshka II',src:'./assets/music.ogg'},
 {title:'Olexii — Laxal (Original Mix)',src:'./assets/music-laxal.mp3'},
 {title:'Hexer — Splitter',src:'./assets/music-splitter.mp3'},
 {title:'War Scenes — Strainz (Original Mix)',src:'./assets/music-strainz.mp3'},
 {title:'Olexii — Dark Mode',src:'./assets/music-dark-mode.mp3'}
]);
export const MUSIC_MODES=Object.freeze(['sequence','repeat','shuffle']);
export function createPlaylist({makeAudio=()=>new Audio(),tracks=TRACKS,rng=Math.random,storage=null,change=()=>{},raf=fn=>requestAnimationFrame(fn),cancel=id=>cancelAnimationFrame(id),now=()=>performance.now()}={}){
 let saved={};try{saved=JSON.parse(storage?.getItem('141-playlist')||'{}')}catch{}
 let index=Number.isInteger(saved.index)&&tracks[saved.index]?saved.index:0,mode=MUSIC_MODES.includes(saved.mode)?saved.mode:'sequence',manualPaused=false,started=false,token=0,fade=0,bag=[],history=[],target=0,failed=false;
 const a=makeAudio();a.preload='none';a.volume=0;
 function state(){return {index,mode,playing:!a.paused&&!failed,manualPaused,started,title:tracks[index].title,failed}}
 function emit(){try{storage?.setItem('141-playlist',JSON.stringify({index,mode}))}catch{}change(state())}
 function load(){if(fade)cancel(fade);fade=0;a.src=tracks[index].src;a.loop=mode==='repeat';a.volume=target;failed=false}
 function refill(){bag=Array.from({length:tracks.length},(_,i)=>i).filter(i=>i!==index);for(let i=bag.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}}
 function play(){if(manualPaused)return Promise.resolve(false);if(started&&!a.paused&&!failed)return Promise.resolve(true);if(!started){started=true;load()}const t=++token;failed=false;try{return Promise.resolve(a.play()).then(()=>{if(t!==token)return false;emit();return true}).catch(()=>{if(t===token){failed=true;emit()}return false})}catch{failed=true;emit();return Promise.resolve(false)}}
 function pause(){manualPaused=true;++token;a.pause();emit()}
 function toggle(){if(!a.paused&&!failed){pause();return Promise.resolve(false)}manualPaused=false;return play()}
 function go(i,remember=true){if(i===index&&started){a.currentTime=0;if(!manualPaused)void play();emit();return}if(remember)history.push(index);index=(i+tracks.length)%tracks.length;++token;const wasStarted=started;if(wasStarted){a.pause();load();if(!manualPaused)void play()}emit()}
 function next(auto=false){if(auto&&mode==='repeat'){a.currentTime=0;if(!manualPaused)void play();return}if(mode==='shuffle'){if(!bag.length)refill();go(bag.pop()??index)}else go(index+1)}
 function prev(){if(mode==='shuffle'&&history.length){const i=history.pop();bag=bag.filter(x=>x!==i);go(i,false)}else go(index-1,false)}
 function setMode(m){if(!MUSIC_MODES.includes(m))return;mode=m;a.loop=m==='repeat';bag=[];history=[];emit()}
 function setVolume(value){target=Math.max(0,Math.min(1,Number(value)||0));if(fade)cancel(fade);const from=a.volume,start=now(),duration=target<from?125:430;
  if(!started||a.paused){a.volume=target;fade=0;return}
  const tick=t=>{const x=Math.min(1,Math.max(0,(t-start)/duration));a.volume=from+(target-from)*(x*x*(3-2*x));fade=x<1?raf(tick):0};fade=raf(tick);
 }
 a.addEventListener('ended',()=>{if(!manualPaused)next(true)});a.addEventListener('error',()=>{failed=true;emit()});a.addEventListener('play',emit);a.addEventListener('pause',emit);
 return {state,play,toggle,pause,next,prev,setMode,setVolume,audio:a};
}
