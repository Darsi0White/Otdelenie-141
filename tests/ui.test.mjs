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
assert.match(code,/const defaults=\{master:\.50,music:\.50/);assert.match(code,/Object\.assign\(settings,JSON\.parse\(localStorage\.getItem\('141-v4-settings'\)/);
console.log('PASS: closed chat, incoming only, deduplicated unread, opening/closing, music default and persistent settings.');

// Actual menu markup is identical for fresh and returning players, with a hidden, separate prologue test.
const markupSrc=code.slice(code.indexOf('function menuMarkup('),code.indexOf('function showMenu('));
const markupFor=unlocked=>new Function('hard','checkpoint','CHAR','ROOMDATA','campaignCleared','ASSETS','streamTestUnlocked',markupSrc+'\nreturn menuMarkup')(false,null,[{id:'vitya',name:'Витя'}],[{label:'ПОМПА'}],[],{vitya:'./assets/vitya.webp'},unlocked);
const markup=markupFor(false);
for(const paused of [false,true]){const html=markup(paused);assert.equal((html.match(/id="online-btn"/g)||[]).length,1);assert(html.indexOf('id="online-btn"')<html.indexOf('class="roster"'))}
assert(!/onlineUnlocked|secretDigits|141-online-unlocked/.test(code));
assert(!markup(false).includes('id="stream-test"'));assert(markup(false).includes('id="stream-code-box" class="stream-code-box" hidden'));
assert(markupFor(true)(false).includes('id="stream-test"'));assert(!markupFor(true)(true).includes('id="stream-test"'));
assert.match(code,/if\(mode==='menu'&&streamTestUnlocked\)start\(0,true,'stream'\)/);assert.match(code,/\$\('online-btn'\)\.onclick=onlineMenu/);
// Execute the exact settings initialization with no saved values, or a saved custom volume.
const settingsSrc=code.slice(code.indexOf('const defaults='),code.indexOf('let s=null,busy=false'));
const loadSettings=stored=>new Function('localStorage',settingsSrc+'\nreturn settings')({getItem:()=>stored});
assert.equal(loadSettings(null).master,.5);assert.equal(loadSettings('{"master":0.24}').master,.24);assert.equal(loadSettings('{"master":0}').master,0);assert.equal(loadSettings('{"music":0.1}').master,.5);
console.log('PASS: always-visible online button; default master volume 50%, saved choices including mute preserved.');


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
const {identify,playerName}=await import('../online-stats.mjs');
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
