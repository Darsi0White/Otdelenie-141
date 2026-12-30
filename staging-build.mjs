// Build only the browser-facing files for the independently deployed staging site.
import {cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {patchVentBuild} from './staging-vent-build.mjs';
const root=fileURLToPath(new URL('.',import.meta.url));
const out=resolve(root,'public-staging');
// Default to a purely static Cloudflare deployment; the separate server is optional.
const onlineEnabled=process.argv.includes('--online');
rmSync(out,{force:true,recursive:true});
mkdirSync(out,{recursive:true});
for(const dir of ['assets','lib'])cpSync(join(root,dir),join(out,dir),{recursive:true});
let patched=0;
for(const name of readdirSync(root)){
 if(!/\.mjs$/.test(name)||/^(server|staging-|online-identity)/.test(name))continue;
 let body=readFileSync(join(root,name),'utf8');
 if(/^game(?:[-.]|$)/.test(name)){
  const original=body;
  body=body.replace(/const ONLINE_API\s*=\s*[^;]+;/g,"const ONLINE_API=location.origin;");
  if(body!==original)patched++;
  if(body.includes('otdelenie-141-online.onrender.com'))throw Error('Production API remains in '+name);
  if(!onlineEnabled&&body.includes('const ONLINE_API=location.origin;')){
   body=body.replace(/async function net\(path,ctx,body,options=\{\}\)\s*\{/,'async function net(path,ctx,body,options={}){throw Error("Онлайн-режим отключён в тестовой версии");');
   body=body.replace(/function resumeOnline\(\)\s*\{/,'function resumeOnline(){clearOnlineSession();return false;');
   body=body.replace(/function onlineMenu\(\)\s*\{/,`function onlineMenu(){const paused=menuPaused;setModal('<div class="eyebrow">ОНЛАЙН • ТЕСТОВАЯ ВЕРСИЯ</div><h2>Онлайн-режим отключён в тестовой версии</h2><div class="row"><button id="back" class="btn primary">НАЗАД</button></div>','online-error');$('back').onclick=()=>showMenu(paused);return;`);
   if(!body.includes('Онлайн-режим отключён в тестовой версии</h2>')||!body.includes('function resumeOnline(){clearOnlineSession();return false;')||!body.includes('async function net(path,ctx,body,options={}){throw Error('))throw Error('Offline isolation patch failed: '+name);
  }
  body=body.replaceAll('ПРЯМОЙ ЭФИР</span>','ТЕСТОВЫЙ ЭФИР</span>')
   .replace(/(<span class="stream-build">)([^<]+)(<\/span>)/g,'$1TEST · $2$3');
 }
 writeFileSync(join(out,name),body);
}
if(!patched)throw Error('No game client was redirected to staging');
let html=readFileSync(join(root,'index.html'),'utf8');
html=html.replace(/<title>[^<]*<\/title>/,'<title>Отделение 141 — Тестовая версия | 3D</title>')
 .replace('</head>','<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="connect-src \'self\'"><style>.staging-indicator{display:inline-block;font:700 9px/1.1 system-ui,sans-serif;letter-spacing:.08em;color:#24170b;background:#ffca73;border:1px solid #fff0b0;padding:3px 6px;border-radius:3px;white-space:nowrap;margin-top:5px}.stream-build{color:#ffca73!important}</style></head>')
 .replace('<div id="progress" class="progress"></div>','<div id="progress" class="progress"></div><span class="staging-indicator">ТЕСТОВАЯ ВЕРСИЯ</span>');
writeFileSync(join(out,'index.html'),html);
if(!onlineEnabled){patchVentBuild(root,out);html=readFileSync(join(out,'index.html'),'utf8');}
const entry=html.match(/<script\s+type="module"\s+src="\.\/([^"]+)"/)?.[1];
if(!entry||!readFileSync(join(out,entry.split('?')[0]),'utf8').includes('const ONLINE_API=location.origin;'))throw Error('Active entry does not use staging API');
const version=JSON.parse(readFileSync(join(root,'version.json'),'utf8'));
writeFileSync(join(out,'version.json'),JSON.stringify({...version,environment:'staging',online:onlineEnabled,...(!onlineEnabled?{experiment:'vent-poisonika-5'}:{})})+'\n');
writeFileSync(join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
console.log('Staging build:',version.version,entry,'patched',patched,'clients; online:',onlineEnabled);
