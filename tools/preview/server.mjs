// Local site, Auth and PostgREST gateway. Only the server process sees private keys.
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { handle } from '../../supabase/functions/trinorya-journey/handler.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const host = '127.0.0.1:8794';
const origin = 'http://' + host;
const env = { ...process.env, SUPABASE_URL: origin, TRINORYA_ORIGINS: origin };
if (!env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY || !env.OPENAI_API_KEY) throw Error('Start with tools/preview/start.py');
const mime = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.json':'application/json', '.webmanifest':'application/manifest+json', '.tsv':'text/tab-separated-values; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.woff2':'font/woff2', '.ico':'image/x-icon' };
http.createServer(async(req,res) => {
  function send(status,body,type='text/plain'){ res.writeHead(status,{'Content-Type':type, 'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end(body); }
  try {
    if(req.headers.host !== host) return send(403,'Unknown host');
    if(req.headers.origin && req.headers.origin !== origin) return send(403,'Invalid origin');
    const url = new URL(req.url, origin);
    const route = decodeURIComponent(url.pathname);
    if(route === '/auth-config.js') return send(200,'window.DT_SUPABASE='+JSON.stringify({url:origin,key:env.SUPABASE_ANON_KEY})+';',mime['.js']);
    const parts = [];
    let size = 0;
    for await(const part of req){ size += part.length; if(size > 1024*1024) return send(413,'Request too large'); parts.push(part); }
    const body = parts.length ? Buffer.concat(parts) : undefined;
    if(route === '/functions/v1/trinorya-journey'){
      const result = await handle(new Request(url, {method:req.method, headers:req.headers, body}),env);
      return send(result.status,await result.text(),'application/json');
    }
    const prefix = route.startsWith('/auth/v1/') ? '/auth/v1' : route.startsWith('/rest/v1/') ? '/rest/v1' : null;
    if(prefix){
      const upstream = prefix === '/auth/v1' ? 'http://127.0.0.1:55234' : 'http://127.0.0.1:55233';
      const headers = new Headers(req.headers);
      for(const key of ['host','connection','content-length','accept-encoding','transfer-encoding']) headers.delete(key);
      const data = await fetch(upstream + url.pathname.slice(prefix.length) + url.search, {method:req.method, headers, body, redirect:'manual'});
      for(const [key,val] of data.headers) if(!['content-encoding','transfer-encoding','content-length','connection','cache-control'].includes(key)) res.setHeader(key,val);
      res.setHeader('Cache-Control','no-store'); res.statusCode=data.status; res.end(Buffer.from(await data.arrayBuffer())); return;
    }
    if(req.method !== 'GET' && req.method !== 'HEAD') return send(405,'Unsupported method');
    if(route === '/sw.js') return send(404,'Preview caching disabled');
    if(route.split('/').some(part=>part.startsWith('.')) || /^\/(?:supabase|tools)\//.test(route)) return send(404,'Unknown path');
    const file = path.resolve(root,'.'+(route.endsWith('/') ? route+'index.html' : route));
    const type = mime[path.extname(file)]; if(!file.startsWith(root) || !type) return send(404,'Unknown path');
    let content=await readFile(file);
    if(route==='/' || route==='/index.html') content=content.toString().replace("if('serviceWorker' in navigator)","if(false)").replace('<title>Divine Trinity · Beta</title>','<title>Divine Trinity · Journey preview</title>').replace('title="This site is in beta">Beta','title="Isolated preview">Preview');
    send(200,req.method === 'HEAD' ? '' : content,type);
  } catch(e){ if(e.code !== 'ENOENT') console.error('Preview request failed:',e.name, e.cause?.code || ''); if(!res.headersSent) send(e.code === 'ENOENT' ? 404 : 502,'Preview request failed'); else res.end(); }
}).listen(8794,'127.0.0.1',()=>console.info('Preview ready at '+origin));
