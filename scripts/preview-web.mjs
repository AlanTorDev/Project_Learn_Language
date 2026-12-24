import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const mimeTypes = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon', '.woff2':'font/woff2', '.woff':'font/woff' };

/** Serve the built Angular application on loopback; navigations fall back to index.html. */
export function createPreviewServer(directory) {
  const root=resolve(directory);
  return createServer(async (req,res)=>{
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;}
    let pathname;
    try{pathname=decodeURIComponent(new URL(req.url??'/', 'http://localhost').pathname);}catch{res.writeHead(400);res.end('Bad request');return;}
    if(pathname.includes('\0')||pathname.includes('\\')){res.writeHead(400);res.end('Bad request');return;}
    let file=resolve(root,`.${pathname}`);
    if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);res.end('Forbidden');return;}
    try{const info=await stat(file);if(info.isDirectory())file=resolve(file,'index.html');await stat(file);}catch{
      if(extname(pathname)){res.writeHead(404);res.end('Not found');return;}
      file=resolve(root,'index.html');
      try{await stat(file);}catch{res.writeHead(503);res.end('Build not found. Run pnpm build:web first.');return;}
    }
    const extension=extname(file).toLowerCase();
    res.writeHead(200,{'Content-Type':mimeTypes[extension]??'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD'){res.end();return;}
    const stream=createReadStream(file);stream.on('error',()=>res.destroy());stream.pipe(res);
  });
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env['LINGUAFLOW_PREVIEW_PORT']??5173);
  if(!Number.isInteger(port)||port<1||port>65535){console.error('Invalid LINGUAFLOW_PREVIEW_PORT');process.exitCode=1;}
  else createPreviewServer(resolve('dist/web/browser')).listen(port,'127.0.0.1',()=>console.log(`LinguaFlow preview: http://127.0.0.1:${port}/`));
}
