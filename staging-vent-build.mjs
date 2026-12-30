import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
// Inject only into the independent static staging client. Base files never change.
export function patchVentBuild(root,out){
 writeFileSync(join(out,'assets','poisonika.webp'),Buffer.from(readFileSync(join(root,'poisonika-art.b64'),'utf8').trim(),'base64'));
 const read=n=>readFileSync(join(out,n),'utf8'),write=(n,s)=>writeFileSync(join(out,n),s);
 function patch(s,from,to){if(!s.includes(from))throw Error('Missing vent patch anchor: '+from.slice(0,100));return s.replace(from,to)}
 let rules=read('rules.mjs');
 rules=patch(rules,"\n];\n\nexport const ITEMS=",",\n {id:'poisonika',name:'POISONIKA',title:'Poisonika',room:'ВЕРОНИЧКА',hp:5,p:5,pool:[],line:'',win:'Секретная комната пройдена. Путь открыт.'}\n];\n\nexport const ITEMS=");
 rules=patch(rules,'[4,5,5,6,6][s.roomStage??s.stage]','[4,5,5,6,6,5][s.roomStage??s.stage]');
 rules=patch(rules,'const character=s.online?s.characters[a]:a===\'e\'?s.stage:null;','const character=s.online?s.characters[a]:a===\'e\'?s.stage:null;\n  if(character===5)continue;');
 // Trial balance: improve Rostik's endurance without changing his items.
 rules=patch(rules,"room:'ГАЗЯВА',hp:5,p:5","room:'ГАЗЯВА',hp:6,p:5");
 // Preserve Narek's seven item effects. Sparky and elite warriors draw at 2/3 of the other cards' weight.
 rules=patch(rules,"return choice(available,rng)","if(stage===3)return choice(available.flatMap(id=>Array(['sparky','elite'].includes(id)?2:3).fill(id)),rng);\n return choice(available,rng)");
 write('rules-vent.mjs',rules);
 let game=read('game-7536.mjs');
 game="import {SECRET_STAGE,newVent,ventOpen,turnBolt,ventVictoryRoute,ventActionAllowed,VITYA_WALL_LAYOUT} from './vent-rules.mjs?v=veronika6';\n"+game;
 game=patch(game,"./rules.mjs?v=7.5.36","./rules-vent.mjs?v=veronika6");
 game=patch(game,'const ASSETS={','const ASSETS={"poisonika":"./assets/poisonika.webp?v=approved3",');
 game=patch(game,"\n];\n// The server still selects",",\n {accent:0x9e786d,wall:0x332b32,light:0xd9a89a,sign:'ВЕРОНИЧКА',weapon:'shotgun',label:'ДРОБОВИК',sub:'ВЕРОНИЧКА',floor:0x302b2f}\n];\n// The server still selects");
 game=patch(game,'if(neutral)i=5;room.name','if(neutral)i=5;else if(i===SECRET_STAGE)i=6;room.name');
 // In Vitya's room, move only the right sector box to the next bay.
 game=patch(game,"let cab=group(room,sx*4.17,0,.8);","let cab=group(room,i===0&&sx===1?VITYA_WALL_LAYOUT.sectorX:sx*4.17,0,i===0&&sx===1?VITYA_WALL_LAYOUT.sectorZ:.8);");
 game=patch(game,'prepareShotResources(weaponKind);','prepareShotResources(weaponKind);\n if(i===0&&!neutral)attachVent();else ventRig=null;');
 // Use the same articulated 3D sculpt with a separate female contour.
 game=patch(game,'\n];\nfunction sampleContour',",\n {id:'poisonika',hair:0x594537,skin:0xb9806d,cloth:0x292426,hood:true,neck:.481,hairEnd:.32,eye:.260,nose:.330,mouth:.375,head:[[.007,.465,.535,.020],[.026,.397,.607,.115],[.054,.348,.652,.170],[.09,.314,.686,.190],[.13,.291,.709,.208],[.17,.277,.723,.214],[.215,.264,.736,.220],[.26,.265,.735,.220],[.30,.282,.718,.225],[.34,.302,.698,.217],[.38,.323,.677,.186],[.42,.352,.648,.147],[.451,.382,.618,.101],[.481,.433,.567,.073]],body:[[.395,.35,.65,.085],[.426,.245,.755,.135],[.475,.162,.838,.180],[.52,.146,.854,.208],[.58,.205,.795,.224],[.67,.24,.76,.225],[.80,.263,.737,.211],[.94,.298,.702,.185]]}\n];\nfunction sampleContour");
 game=patch(game,"else if(dense[i][0]<((d.id==='vitya'?", "else if(d.id==='poisonika'&&dense[i][0]<.445||dense[i][0]<((d.id==='vitya'?");
 // Hair belongs to the textured continuous head and torso surfaces; no overlapping brown ellipsoids.
 game=patch(game,"const d=actorLook[i],c=CHAR[i];","const d=actorLook[i],c=CHAR[i];if(i===SECRET_STAGE)detail=true;");
 game=patch(game,"let shY=(figBase-shV)*figHeight,shX=.418+","if(i===SECRET_STAGE)shV=.49;\n let shY=(figBase-shV)*figHeight,shX=(i===SECRET_STAGE?.315:.418)+");
 // Preserve her approved face/hair but do not paint the portrait's hands onto the torso.
 game=patch(game,"pos.push(x,y,z);uv.push(u,1-v);","pos.push(x,y,z);const texU=!isHead&&d.id==='poisonika'?.5+(u-.5)*(1-.42*T.MathUtils.smoothstep(v,.80,.935)):u;uv.push(texU,1-v);");
 game=patch(game,"function arm(side){\n   let a=group(torso,side*shX,shY,.01)", "function arm(side){\n   if(i===SECRET_STAGE)return makePoisonikaArm(torso,side,shX,shY,cloth,skin);\n   let a=group(torso,side*shX,shY,.01)");
 game=patch(game,"root.scale.set(1.62,1.48,1.14);","root.scale.set(i===SECRET_STAGE?1.50:1.62,1.48,1.14);");
 game=patch(game,"x.userData.interaction?.type==='slavik'","(x.userData.interaction?.type==='slavik'||x.userData.interaction?.type?.startsWith('vent-'))");
 game=patch(game,"if(o)return o}return null}","if(o&&o.visible&&(o.userData.interaction.type.startsWith('vent-')?ventCanInteract(o.userData.interaction.type):ventFlow?.phase!=='choice'))return o}return null}");
 game=patch(game,"function interactionLabel(d){","function interactionLabel(d){\n if(d.type==='vent-bolt')return '';\n if(d.type==='vent-door')return s?.winner==='p'?'Следующая комната':'';\n if(d.type==='vent-grille')return ventCanInteract('vent-grille')?'Пройти через вентиляцию':'';");
 game=patch(game,"h.textContent=interactionLabel(d);h.classList.toggle", "h.textContent=interactionLabel(d);if(!h.textContent){h.hidden=true;$('viewport').style.cursor='pointer';return}h.classList.toggle");
 // Route prompts are necessary navigation even if ordinary item hints are disabled.
 game=patch(game,"hoverObject&&settings.tooltip&&(!busy||hoverObject.userData.interaction.type==='slavik')","hoverObject&&(settings.tooltip||ventFlow?.phase==='choice'&&hoverObject.userData.interaction.type.startsWith('vent-'))&&(!busy||hoverObject.userData.interaction.type==='slavik')");
 game=patch(game,"let d=o.userData.interaction;if(d.type==='slavik')","let d=o.userData.interaction;if(d.type.startsWith('vent-')){ventChoiceAction(d);return}if(d.type==='slavik')");
 game=patch(game,"if(!reactionAllowed(stage,result)","if(stage===SECRET_STAGE||!reactionAllowed(stage,result)");
 game=patch(game,"function nextRoomAfterVictory(state){return state?.winner==='p'&&!state.online&&state.stage<CHAR.length-1?state.stage+1:null}","function nextRoomAfterVictory(state){if(state?.winner!=='p'||state.online)return null;if(state.stage===SECRET_STAGE)return demo?null:1;return state.stage<4?state.stage+1:null}");
 game=patch(game,"if(!room)return;if(mode==='spectate'&&watchRig)","if(!room)return;if(tickVentSpecial(now))return;if(mode==='spectate'&&watchRig)");
 game=patch(game,"tickGlebPets(animTime);let roll=","tickGlebPets(animTime);tickVentRoom(now,cpos,dir);let roll=");
 game=patch(game,"if(mode!=='play'||horror||prologue||transitionAnim)return;drag=","if(ventFlow?.phase==='duct-exit'){ductPick(e);return}if(ventFlow&&ventFlow.phase!=='choice'||mode!=='play'||horror||prologue||transitionAnim)return;drag=");
 game=patch(game,"for(let i=0;i<checkpoint.stage;i++)","for(let i=0;i<(checkpoint.stage===SECRET_STAGE?1:checkpoint.stage);i++)");
 game=patch(game,"String(s.stage+1).padStart(2,'0')+' / 05';$('progress').innerHTML=s.online?'':CHAR.map","s.stage===SECRET_STAGE?'БОНУС':String(s.stage+1).padStart(2,'0')+' / 05';$('progress').innerHTML=s.online?'':CHAR.slice(0,5).map");
 game=patch(game,"<div class=\"roster\">${CHAR.map","<div class=\"roster\">${CHAR.filter((c,i)=>i!==SECRET_STAGE||campaignCleared.includes(SECRET_STAGE)).map");
 game=patch(game,"if(!pause){clearStory();","if(!pause){clearVentFlow();clearStory();");
 game=patch(game,"hard=s.hard;hideModal();route()","hard=s.hard;hideModal();if(ventFlow?.phase==='choice'){ventVictory();return}route()");
 game=patch(game,"function start(stage,isDemo=false,withStory=false){if(!ensureGameScene())return;","function start(stage,isDemo=false,withStory=false){if(!ensureGameScene())return;clearVentFlow();if(stage===0||stage===SECRET_STAGE)stage3d=-1;");
 game=patch(game,"cinematic('КОМНАТА '+(stage+1)+' / 5'","cinematic(stage===SECRET_STAGE?'ВЕРОНИЧКА':'КОМНАТА '+(stage+1)+' / 5'");
 game=patch(game,"function finish(){if(!s||!s.winner)return;","function finish(){if(!s||!s.winner||ventFlow?.phase==='choice')return;if(s.winner==='p')prepareVentVictory();");
 game=patch(game,"if(next!==null){runTransition('exit',()=>start(next,wasDemo))}else if(s.stage===CHAR.length-1&&!s.online)","if(s.stage===0&&ventRig&&ventVictoryRoute(ventState)==='choice'){ventVictory();return}if(next!==null){runTransition('exit',()=>start(next,wasDemo))}else if(s.stage===4&&!s.online)");
 game=patch(game,"function playCharacterVoice(event,side,id,result){const cue=","function playCharacterVoice(event,side,id,result){if(s?.stage===SECRET_STAGE&&!s.online)return;const cue=");
 // Avoid random horror interludes competing with the warning or secret route.
 game=patch(game,"function tickHorror(now,cpos,dir,dt){","function tickHorror(now,cpos,dir,dt){if(ventFlow||ventWarning>now||s?.stage===SECRET_STAGE)return;");
 game=game.replaceAll('class="stream-build">7.5.36','class="stream-build">7.5.36 · VENT');
 game=patch(game,'bootGame().catch(err=>',readFileSync(join(root,'staging-vent-runtime.txt'),'utf8')+'\nbootGame().catch(err=>');
 write('game-vent.mjs',game);
 write('index.html',patch(read('index.html'),'src="./game-7536.mjs"','src="./game-vent.mjs?v=veronika6"'));
}
