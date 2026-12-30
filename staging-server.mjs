import {createReadStream, statSync, realpathSync, existsSync} from 'node:fs';
import {resolve, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from './server.mjs';
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.woff2':'font/woff2'};
const publicDir=fileURLToPath(new URL('./public-staging/',import.meta.url));
export function createStagingServer({externalUrl=process.env.RENDER_EXTERNAL_URL,port=Number(process.env.PORT)||8080,options={}}={}){
 if(!existsSync(resolve(publicDir,'index.html')))throw Error('Run node staging-build.mjs first');
 const root=realpathSync(publicDir);
 const allowedOrigins=['http://localhost:'+port,'http://127.0.0.1:'+port];
 if(externalUrl)allowedOrigins.push(new URL(externalUrl).origin);
 const server=createServer({...options,allowedOrigins});
 const api=server.listeners('request')[0];
 server.removeListener('request',api);
 server.on('request',(req,res)=>{
  let path;
  try{path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400);res.end();return}
  if(path==='/healthz'||path.startsWith('/api/')){res.setHeader('X-Robots-Tag','noindex, nofollow');return api(req,res)}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end()}
  if(path==='/')path='/index.html';
  // Serve only the build artifact, never repository metadata or server source.
  let file,stat;
  try{
   if(path.split('/').some(v=>v.startsWith('.'))||path.includes('\\'))throw Error('invalid path');
   file=realpathSync(resolve(root,'.'+path));
   if(!file.startsWith(root+sep))throw Error('outside public directory');
   stat=statSync(file);
   if(!stat.isFile()||!types[extname(file)])throw Error('not a public file');
  }catch{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});return res.end('Not found')}
  const size=stat.size;
  let start=0,end=size-1,status=200;
  const headers={'Content-Type':types[extname(file)],'Content-Length':size,'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"connect-src 'self'",'Cache-Control':'no-cache','Accept-Ranges':'bytes','Last-Modified':stat.mtime.toUTCString()};
  const range=req.headers.range;
  if(range){
   const m=/^bytes=(\d*)-(\d*)$/.exec(range);
   if(m&&(m[1]||m[2])){
    if(m[1]){start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),size-1):size-1}
    else {start=Math.max(0,size-Number(m[2]));end=size-1}
   }
   if(!m||!(m[1]||m[2])||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
   status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+size;headers['Content-Length']=end-start+1;
  }
  res.writeHead(status,headers);
  if(req.method==='HEAD'||size===0)return res.end();
  const stream=createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
 });
 return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT)||8080;
 const server=createStagingServer({port});
 server.listen(port,'0.0.0.0',()=>console.log('141 STAGING ready on port '+port));
 process.on('SIGTERM',()=>{server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),10000).unref()});
}
