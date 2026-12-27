import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createVoicePlayer,vityaVoiceCue as cue} from '../voice.mjs';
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
const clips=[];
const player=createVoicePlayer(url=>{
 const file=url.split('?')[0];assert(fs.statSync(new URL('../'+file,import.meta.url)).size>1000);
 const audio={url,plays:0,pauses:0,volume:0,currentTime:0,play(){this.plays++;return Promise.resolve()},pause(){this.pauses++}};
 clips.push(audio);return audio;
});
assert.equal(clips.length,5);
player.setVolume(.85*.8);
assert(clips.every(a=>a.volume===.68||Math.abs(a.volume-.68)<1e-10));
assert(player.play('entry'));assert(player.play('burger'));assert.equal(clips[0].pauses,1);
assert(player.play('loss'));assert.equal(clips[1].pauses,1);
assert.equal(player.play('win'),false);assert.equal(player.play('chipmunk'),false);
player.reset();assert.equal(clips[3].pauses,1);player.setVolume(0);assert.equal(player.play('burger'),false);
player.setVolume(.5);assert(player.play('chipmunk'));assert.equal(clips[2].volume,.5);
assert(!player.play('invalid'));assert(!player.play('toString'));
const code=fs.readFileSync(new URL('../game.mjs',import.meta.url),'utf8');
assert.match(code,/voices:\.80/);
assert.match(code,/\['voices','Реплики','Голос персонажей'\]/);
assert.match(code,/transitionAnim===a\)playVitya\('entry'\)/);
assert.match(code,/objectFx\('e',r\);playVitya\('item','e',r.id\)/);
assert.match(code,/s=ev.state;playVitya\('item',side,r.id\)/);
assert.match(code,/function finish\(\).*playVitya\('outcome'\)/);
assert.match(code,/if\(r.winner\)\{playVitya\('outcome'\)/);
assert.match(code,/leaveOnline\(true\);opponentFallen=won/);
console.log('PASS: Vitya cues, valid events, online sides, outcomes, priority, volume, reset, all 5 audio assets and integration.');
