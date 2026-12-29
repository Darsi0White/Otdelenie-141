import assert from 'node:assert/strict';
import fs from 'node:fs';
const code=fs.readFileSync(new URL('../game.mjs',import.meta.url),'utf8');
const range=code.slice(code.indexOf('function countUnreadChat'),code.indexOf('async function sendChat'));
const els=new Map();
const el=()=>({hidden:true,textContent:'',scrollHeight:0,scrollTop:0,clientHeight:100,children:[],classes:new Set(),append(...children){this.children.push(...children)},replaceChildren(){this.children=[]},setAttribute(){},focus(){},classList:{toggle(){}}});
function get(id){if(!els.has(id)){let o=el();o.classList.toggle=(k,v)=>v?o.classes.add(k):o.classes.delete(k);els.set(id,o)}return els.get(id)}
const CHAR=[{title:'Глеб'}],s={stage:0},document={createElement:el};
const ctx={chatSeq:0,chatUnread:0};let online=ctx;
const {renderChat,toggleChat}=new Function('$','document','CHAR','s','online','storeOnline',range+'\nreturn {renderChat,toggleChat}')(get,document,CHAR,s,online,()=>{});
const messages=[{id:1,side:'p',text:'Привет'},{id:2,side:'e',text:'Привет!'},{id:3,side:'e',text:'Играем'}];
renderChat(ctx,messages);assert.equal(ctx.chatUnread,2);assert(get('chat-toggle').classes.has('chat-unread'));renderChat(ctx,messages);assert.equal(ctx.chatUnread,2);
toggleChat(true);assert.equal(ctx.chatUnread,0);assert(!get('chat-toggle').classes.has('chat-unread'));
messages.push({id:4,side:'e',text:'Открыт чат'});renderChat(ctx,messages);assert.equal(ctx.chatUnread,0);
toggleChat(false);messages.push({id:5,side:'p',text:'Моё сообщение'});renderChat(ctx,messages);assert.equal(ctx.chatUnread,0);
messages.push({id:6,side:'e',text:'Новое'});renderChat(ctx,messages);assert.equal(ctx.chatUnread,1);
assert.match(code,/const defaults=\{master:\.50,music:\.30/);assert.match(code,/Object\.assign\(settings,JSON\.parse\(localStorage\.getItem\('141-v4-settings'\)/);
console.log('PASS: closed chat, incoming only, deduplicated unread, opening/closing, music default and persistent settings.');

// Actual menu markup is identical for fresh and returning players, with the campaign introduction enabled by default.
const markupSrc=code.slice(code.indexOf('function menuMarkup('),code.indexOf('function showMenu('));
const markupFor=()=>new Function('hard','checkpoint','CHAR','ROOMDATA','campaignCleared','ASSETS',markupSrc+'\nreturn menuMarkup')(false,null,[{id:'vitya',name:'Витя'}],[{label:'ПОМПА'}],[],{vitya:'./assets/vitya.webp'});
const markup=markupFor();
for(const paused of [false,true]){const html=markup(paused);assert.equal((html.match(/id="online-btn"/g)||[]).length,1);assert(html.indexOf('id="online-btn"')<html.indexOf('class="roster"'))}
for(const id of ['start','normal','hard','stream-follow','settings-menu','rules','stream-feed'])assert(markup().includes('id="'+id+'"'));
assert(markup().includes('Смотреть трансляцию'));
const shuffle=new Function(markupSrc+';return {shuffledStreamNames,STREAM_CHAT_NAMES,shuffledStreamText,STREAM_CHAT_TEXT}')();
for(let i=0;i<100;i++){const a=shuffle.shuffledStreamNames();assert.equal(new Set(a).size,shuffle.STREAM_CHAT_NAMES.length);assert.deepEqual([...a].sort(),[...shuffle.STREAM_CHAT_NAMES].sort())}
assert.notDeepEqual(shuffle.shuffledStreamNames(()=>0),shuffle.shuffledStreamNames(()=>.999));
const viewerPhrases=['Когда элден ринг?','139','лулумбоча придет?','газява','Лера Морфи','давай кукинг','додеп в кс ждем','бк в доте будет?'];
for(const msg of viewerPhrases)assert(shuffle.STREAM_CHAT_TEXT.includes(msg),'menu includes '+msg);
for(let i=0;i<100;i++){const a=shuffle.shuffledStreamText();assert.deepEqual(a.sort(),[...shuffle.STREAM_CHAT_TEXT].sort())}
assert.notDeepEqual(shuffle.shuffledStreamText(()=>0),shuffle.shuffledStreamText(()=>.999));
console.log('PASS: all eight requested messages appear in every shuffled chat cycle.');

assert(!/onlineUnlocked|secretDigits|141-online-unlocked/.test(code));
for(const paused of [false,true])assert(!/stream-test|stream-code|ТЕСТ · НОВЫЙ ПРОЛОГ/.test(markup(paused)));
assert(!/streamTestUnlocked|streamVersionTaps|processStreamMenuKey|STREAM_TEST_CODE|2361/.test(code));
assert.match(code,/\$\('online-btn'\)\.onclick=onlineMenu/);
// Execute the exact settings initialization with no saved values, or a saved custom volume.
const settingsSrc=code.slice(code.indexOf('const defaults='),code.indexOf('let s=null,busy=false'));
const loadSettings=stored=>new Function('localStorage',settingsSrc+'\nreturn settings')({getItem:()=>stored});
assert.equal(loadSettings(null).master,.5);assert.equal(loadSettings('{"master":0.24}').master,.24);assert.equal(loadSettings('{"master":0}').master,0);assert.equal(loadSettings('{"music":0.1}').master,.5);
assert.equal(loadSettings(null).music,.30);assert.equal(loadSettings('{"music":0.55}').music,.55);assert.equal(loadSettings('{"music":0}').music,0);
const watchAudioSrc=code.slice(code.indexOf('function toggleWatchAudio('),code.indexOf('async function watchRoom('));
let volumeCalls=0, saved=null;const watchSettings=loadSettings(null);
const watchAudio=new Function('$','settings','localStorage','volumes',watchAudioSrc+'\nreturn {bindWatchAudio,toggleWatchAudio}') (get,watchSettings,{setItem:(k,v)=>saved=JSON.parse(v)},()=>volumeCalls++);
watchAudio.bindWatchAudio();assert(get('watch-audio').hidden);get('watch-audio-toggle').onclick();assert(!get('watch-audio').hidden);assert.equal(get('watch-volume-music').value,'0.3');
get('watch-volume-music').value='0.17';get('watch-volume-music').oninput();assert.equal(watchSettings.music,.17);assert.equal(saved.music,.17);assert.equal(volumeCalls,1);assert.equal(get('watch-value-music').textContent,'17%');
get('watch-audio-close').onclick();assert(get('watch-audio').hidden);assert.match(code,/waitWatchMilestone\(f,f\.impactAt\)/);
console.log('PASS: music defaults to 30%, master 50%, previous values/mute preserved; spectator sound opens and persists without leaving match.');


// Nicknames cannot be typed or persisted; existing profile identity is unchanged.
assert(!code.includes('id="online-nick"'));assert(!code.includes('saveProfile('));
assert(code.includes('id="online-name"'));
assert(!/profileKey:p.key,name:/.test(code));
const profileSrc=code.slice(code.indexOf('function onlineProfile(){'),code.indexOf('function onlineMenu(){'));
const stored=new Map([['141-online-profile',JSON.stringify({key:'a'.repeat(64),name:'OLD NICK'})]]);
const localStorage={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)};
const {onlineProfile,onlineProfileName,safeOnlineName}=new Function('localStorage','crypto','TextEncoder','let onlineProfileCache=null;'+profileSrc+';return {onlineProfile,onlineProfileName,safeOnlineName}')(localStorage,(await import('node:crypto')).webcrypto,TextEncoder);
assert.equal(onlineProfile().key,'a'.repeat(64));
assert.deepEqual(JSON.parse(stored.get('141-online-profile')),{key:'a'.repeat(64)});
const {identify,playerName}=await import('../online-identity.mjs');
assert.equal(await onlineProfileName(),playerName(identify('a'.repeat(64))));
assert.equal(safeOnlineName('spoof'),'Игрок');
assert.equal(safeOnlineName('Игрок 1234567890'),'Игрок 1234567890');
console.log('PASS: no custom nickname input/storage and stable generated alias matches server.');

assert(!code.includes('id="online-stats"'));
assert(!code.includes('function onlineStats('));
assert(!code.includes('/api/stats'));
assert(!code.includes('учитывается в рейтинге'));
console.log('PASS: online menu has no personal stats or leaderboard entry point.');

// Rules are generated directly from the authoritative pools and presentation aliases.
const {CHAR:ruleChars,COMMON,ITEMS}=await import('../rules.mjs');
const ruleAliasSrc=code.slice(code.indexOf('ITEMS.vape.name='),code.indexOf('/* Original three-dimensional'));
const ruleMarkupSrc=code.slice(code.indexOf('function rulesMarkup('),code.indexOf("function rules(back="));
const displayItems=structuredClone(ITEMS);
const reference=new Function('CHAR','COMMON','ITEMS',ruleAliasSrc+'\n'+ruleMarkupSrc+'\nreturn rulesMarkup()')(ruleChars,COMMON,displayItems);
const allIds=[...COMMON,...ruleChars.flatMap(c=>c.pool)];
assert.equal(new Set(allIds).size,23);
for(const id of allIds){
 const entry='<li><b>'+displayItems[id].name+'</b> — '+displayItems[id].desc+'</li>';
 assert.equal(reference.split(entry).length-1,1,'missing or duplicated '+id);
}
for(const c of ruleChars){
 const group=reference.split('<h3>'+c.name+' · '+c.room+'</h3>')[1]?.split('</section>')[0];
 assert(group,'missing group '+c.id);
 for(const id of c.pool)assert(group.includes('<b>'+displayItems[id].name+'</b>'),'wrong pool '+id);
}
assert(reference.includes('Айфон')&&!reference.includes('<b>Вейп</b>'));
assert(reference.includes('45%')&&reference.includes('35%')&&reference.includes('20%')&&reference.includes('80%'));
assert(reference.includes('id="rules-back-top"')&&reference.includes('id="back"'));
console.log('PASS: rules list all 23 current items with correct names, effects and opponent pools; two back buttons.');

const allowanceSrc=code.slice(code.indexOf('function lensAllowance('),code.indexOf('let musicCtx'));
const lensState={actor:{p:{inv:['med','power'],hp:4,max:5,usedLens:true,usedItem:false},e:{inv:[]}},turn:'p',winner:null};
const lensUi=new Function('s','ITEMS',allowanceSrc+'\nreturn {lensAllowance,itemUnavailable}')(lensState,ITEMS);
assert.equal(lensUi.lensAllowance(lensState,true),'ПОСЛЕ ЛУПЫ · ЕЩЁ 1 ПРЕДМЕТ');
assert.equal(lensUi.lensAllowance(lensState,false),'ПОСЛЕ АНИМАЦИИ · ЕЩЁ 1 ПРЕДМЕТ');
lensState.actor.p.hp=5;assert.equal(lensUi.itemUnavailable(0),'Здоровье уже полное. Аптечка не расходуется.');
lensState.actor.p.usedItem=true;assert.equal(lensUi.lensAllowance(lensState,true),'');
lensState.actor.p.usedItem=false;lensState.turn='e';assert.equal(lensUi.lensAllowance(lensState,true),'');
console.log('PASS: explicit lens allowance and full-health hint.');

// Exercise the actual player's item handler, including its animation callback,
// inventory index changes, busy flag, and confirmed second item.
const {initial,replenish,usable,checkedAction,ammoSnapshot,ammoSummary,validItem}=await import('../rules.mjs');
const playerItemSrc=code.slice(code.indexOf('function playerItem('),code.indexOf('function enemyTurn('));
for(const health of [4,5]){
 const state=initial(1,false);replenish(state,()=>.42);
 state.actor.p.hp=health;state.actor.p.inv=['lens','med','power'];state.actor.p.slots=[3,0,4];
 const ui=new Function('initialState','usable','checkedAction','ammoSnapshot','ammoSummary','validInspection','ITEMS',`
 let s=initialState,busy=false,armed=false,held=null,mode='play',lastShotVisual=null,notice='',selected=-1;
 const active=()=>!busy&&s.turn==='p',clearShotNotice=()=>{},log=v=>notice=v,render=()=>{},sound=()=>{},animateItem=()=>{},closeHint=()=>{selected=-1},
 holdItem=i=>{held={type:'item',index:i}},dropHeld=()=>{held=null},objectFx=()=>1850,playCharacterVoice=()=>{},speakPhone=()=>{},delayAfterVoice=fn=>fn(),delay=fn=>fn(),
 ammoItemNotice=(state,side,r)=>r.msg,loadRound=()=>{throw Error('unexpected reload')},route=()=>{busy=false};
 function itemUnavailable(){return s.actor.p.hp===s.actor.p.max?'Здоровье уже полное.':'Недоступно'}
 function localAction(side,kind,index,expected){
  if(ammoSummary(s).revision!==expected)throw Error('stale revision');
  const tx=checkedAction(s,side,kind,index);if(!tx)return null;s=tx.state;return tx.result;
 }
 ${playerItemSrc}
 return {use:playerItem,state:()=>s,active,notice:()=>notice};
 `)(state,usable,checkedAction,ammoSnapshot,ammoSummary,validItem,ITEMS);
 ui.use(0);assert(ui.active());assert.deepEqual(ui.state().actor.p.inv,['med','power']);
 assert(ui.state().actor.p.usedLens&&!ui.state().actor.p.usedItem);
 ui.use(0);
 if(health===4){assert.equal(ui.state().actor.p.hp,5);assert.deepEqual(ui.state().actor.p.inv,['power']);assert(ui.state().actor.p.usedItem)}
 else{assert.equal(ui.state().actor.p.hp,5);assert.deepEqual(ui.state().actor.p.inv,['med','power']);assert(!ui.state().actor.p.usedItem);assert.match(ui.notice(),/полное/)}
 assert(ui.active());
}
console.log('PASS: actual client item handler permits lens then med after animation; full health preserves med.');

// The reload overlay has its own high-specificity selector. Every color must override it, including hardcore.
const css=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
for(const kind of ['mortar','rifle'])for(const state of ['blank','unknown'])assert(css.includes('.game.rifle-reload .cinema-shells .shell.ammo-'+kind+'.'+state+'{'),'reload-specific color override '+kind+' '+state);
console.log('PASS: reload CSS preserves live, blank and unknown colors.');
