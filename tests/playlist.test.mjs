import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createPlaylist,TRACKS} from '../playlist.mjs';
function audio(){const events={};return {paused:true,volume:0,src:'',loop:false,currentTime:0,addEventListener(k,f){(events[k]??=[]).push(f)},fire(k){for(const f of events[k]||[])f()},play(){this.paused=false;this.fire('play');return Promise.resolve()},pause(){this.paused=true;this.fire('pause')}}}
let stored='',a=audio(),frames=[],ms=0;
const storage={getItem:()=>stored,setItem:(k,v)=>stored=v};
const p=createPlaylist({makeAudio:()=>a,storage,rng:()=>.42,raf:f=>(frames.push(f),frames.length),cancel:()=>{},now:()=>ms});
assert.equal(TRACKS.length,5);for(const t of TRACKS)assert(fs.statSync(new URL('../'+t.src,import.meta.url)).size>100000);
p.setVolume(.3);await p.play();assert.equal(a.volume,.3);assert.equal(a.src,TRACKS[0].src);
p.next();await Promise.resolve();assert.equal(p.state().index,1);a.fire('ended');assert.equal(p.state().index,2);
p.setMode('repeat');assert(a.loop);a.currentTime=20;a.fire('ended');assert.equal(p.state().index,2);assert.equal(a.currentTime,0);
p.next();assert.equal(p.state().index,3);p.prev();assert.equal(p.state().index,2);
p.setMode('shuffle');let seen=new Set([p.state().index]);for(let i=0;i<4;i++){p.next();seen.add(p.state().index)}assert.equal(seen.size,5);
const last=p.state().index;p.next();assert.notEqual(p.state().index,last);p.prev();assert.equal(p.state().index,last);
p.pause();await p.play();assert(a.paused);p.next();assert(a.paused);await p.toggle();assert(!a.paused);
p.setVolume(.075);ms=200;frames.splice(0).forEach(f=>f(ms));assert(Math.abs(a.volume-.075)<1e-8);
p.setVolume(.3);ms=700;frames.splice(0).forEach(f=>f(ms));assert(Math.abs(a.volume-.3)<1e-8);
const saved=createPlaylist({storage,makeAudio:audio});assert.equal(saved.state().index,p.state().index);assert.equal(saved.state().mode,'shuffle');
console.log('PASS: five supplied tracks, shared player modes, no forced resume, volume fade and persistent selection.');
