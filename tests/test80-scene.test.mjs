import * as THREE from '../lib/three.module.mjs';
import * as rules from '../rules-test-80.mjs';
import {ROSTIK_PORTRAIT} from '../rostik-portrait.mjs';
import {BEER_DATA} from '../beer.mjs';
import {characterVoiceCue,ROSTIK_PHONE_INTRO_MS} from '../voice-test-80.mjs';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');
const els=new Map();const get=id=>{if(!els.has(id))els.set(id,{clientWidth:1366,clientHeight:768,style:{},dataset:{},hidden:true,classList:{toggle(){},add(){},remove(){}}});return els.get(id)};
globalThis.document={createElement(){return createCanvas(256,256)},getElementById:get};globalThis.window={devicePixelRatio:1};
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture()};
const full=fs.readFileSync(new URL('../game-test-80.mjs',import.meta.url),'utf8');
const code=full.split("const game=$('game')")[0].replace(/^import .*$/gm,'');
const helpers=full.slice(full.indexOf('// Test-only interactive placement'),full.indexOf("$('test-take').onclick=revealDeal;"));
const test=`
const settings={quality:'medium',brightness:1.04,motion:true,grain:true,tooltip:true},game={classList:{toggle(){},add(){},remove(){}}};let s=null,armed=false,mode='play',busy=false,demo=false,online=null;
const sounds={},voiceGate={busy:false};function sound(){}function active(){return true}function liveSettingsOpen(){return false}function render(){}function log(){}function paintPlacement(){}
renderer={setPixelRatio(){},shadowMap:{},setSize(){},toneMappingExposure:1};scene=new T.Scene();camera=new T.PerspectiveCamera(59,1366/768,.05,50);camera.position.set(0,2.16,2.98);camera.lookAt(0,.82,-3.02);scene.add(camera);setupViewRig();camera.updateMatrixWorld(true);
const assert=(v,msg)=>{if(!v)throw Error(msg)};
function finite(o){o.traverse(x=>{assert([...x.position.toArray(),...x.quaternion.toArray(),...x.scale.toArray()].every(Number.isFinite),'invalid transform')})}
for(let stage=0;stage<5;stage++){
 s=initial(stage,false);replenish(s);syncScene(s);scene.updateMatrixWorld(true);
 assert(itemModels.length===0,'boxed items must not appear on table');assert(dealCrate&&dealCrate.root.parent===effectGroup,'crate present');
 const head=headPivot.getObjectByName('CharacterHead');assert(head&&!head.frustumCulled&&head.geometry.boundingSphere.radius>0,'persistent head');
 assert(head.morphTargetDictionary.SpeechJaw!==undefined,'speech jaw on each character');finite(head);
 for(const side of ['p','e'])while(pendingItems(s,side).length){let r=placeItem(s,side,availableSlots(s,side).at(-1));assert(r,'place');syncScene(s);finite(room)}
 assert(!placing(s)&&!dealCrate,'box despawns');assert(itemModels.length===8,'eight placed models');
 chargeDisplay(2,2);
 if(loadAnim.handload){tickHandReload(loadAnim.start+500);finite(weapon);for(const sh of loadAnim.handload.shells)finite(sh);}
 finishCharge();assert(weapon.visible,'weapon returns');
 kickTableObjects(true);for(const o of itemModels){tickItemPhysics(o,performance.now()+120);finite(o)}
}
console.log('PASS: all five test rooms, heads and speech targets, 12 slots, boxed items hidden until placed, crate removal, reload transforms and item motion.');
`;
const filtered=helpers.replace(/function paintPlacement\(\)\{[\s\S]*?\n\}/,'');
const fn=new Function('THREE','BEER_DATA','characterVoiceCue','ROSTIK_PHONE_INTRO_MS','ROSTIK_PORTRAIT',...Object.keys(rules),code+'\n'+filtered+'\n'+test);
fn(THREE,BEER_DATA,characterVoiceCue,ROSTIK_PHONE_INTRO_MS,ROSTIK_PORTRAIT,...Object.values(rules));
