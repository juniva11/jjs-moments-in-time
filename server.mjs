import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes,createHash,timingSafeEqual,randomUUID } from 'node:crypto';
import { mkdirSync,readFileSync,writeFileSync,existsSync } from 'node:fs';
import { resolve,dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {validateCase,propose,summary,clean} from './core.mjs';
import {createPayments,offers} from './payments.mjs';
const root=dirname(fileURLToPath(import.meta.url));
const hash=s=>createHash('sha256').update(s).digest('hex');
const token=()=>randomBytes(32).toString('base64url');
export function createApp({dataDir=join(root,'.private'),ownerKey,port=0,paymentOptions={}}={}) {
 mkdirSync(dataDir,{recursive:true});
 const keyFile=join(dataDir,'owner-key.txt');
 if(!ownerKey){if(!existsSync(keyFile))writeFileSync(keyFile,token(),{mode:0o600});ownerKey=readFileSync(keyFile,'utf8').trim();}
 const db=new DatabaseSync(join(dataDir,'cases.sqlite'));
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA secure_delete=ON;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, recovery TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user TEXT,role TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY,user TEXT,data TEXT,created TEXT,updated TEXT,revision INTEGER);
 CREATE INDEX IF NOT EXISTS cases_user ON cases(user);
 CREATE TABLE IF NOT EXISTS resources(id TEXT PRIMARY KEY,data TEXT);`);
 const payments=createPayments(db,paymentOptions);
 const rates=new Map();
 const server=http.createServer(async(req,res)=>{
  const send=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));};
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try {
   const host=`127.0.0.1:${server.address().port}`;
   if(req.headers.host!==host&&req.headers.host!==`localhost:${server.address().port}`)return send(403,{error:'Invalid host.'});
   if(!['GET','HEAD'].includes(req.method)&&req.headers.origin!==`http://${req.headers.host}`)return send(403,{error:'Open the app on this computer before making changes.'});
   const url=new URL(req.url,`http://${host}`),p=url.pathname;
   const read=async()=>{if(!req.headers['content-type']?.startsWith('application/json'))throw new Error('Use a JSON request.');let b='';for await(const chunk of req){b+=chunk;if(b.length>1_000_000)throw new Error('This case is too large.');}return JSON.parse(b||'{}');};
   const cookie=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('fh_session='))?.slice(11)||'';
   const session=db.prepare('SELECT * FROM sessions WHERE token=? AND expires>?').get(hash(cookie),Date.now());
   function login(user,role){const key=token();db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(hash(key),user,role,Date.now()+30*86400000);res.setHeader('Set-Cookie',`fh_session=${key}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000`);}
   if(p==='/api/session'&&req.method==='GET')return send(200,{role:session?.role||'guest'});
   if(p==='/api/payments/catalog'&&req.method==='GET')return send(200,{mode:payments.mode,offers});
   if(['/api/start','/api/return','/api/owner'].includes(p)&&req.method==='POST'){
    const window=Math.floor(Date.now()/60000),rateKey=`${req.socket.remoteAddress}:${window}`;const n=(rates.get(rateKey)||0)+1;rates.set(rateKey,n);if(rates.size>200)rates.clear();if(n>20)return send(429,{error:'Too many attempts. Wait one minute and try again.'});
    const b=await read();if(p==='/api/start'){if(b.consent!==true)return send(400,{error:'Privacy consent is required.'});const user=randomUUID(),code=token();db.prepare('INSERT INTO users VALUES(?,?)').run(user,hash(code));login(user,'participant');return send(201,{code});}
    if(p==='/api/return'){const user=db.prepare('SELECT id FROM users WHERE recovery=?').get(hash(clean(b.code||'',200)));if(!user)return send(403,{error:'That return code was not recognised.'});login(user.id,'participant');return send(200,{ok:true});}
    const candidate=hash(clean(b.code||'',200));if(!timingSafeEqual(Buffer.from(candidate),Buffer.from(hash(ownerKey))))return send(403,{error:'The owner key was not recognised.'});login('owner','owner');return send(200,{ok:true});
   }
   if(p==='/api/logout'&&req.method==='POST'){db.prepare('DELETE FROM sessions WHERE token=?').run(hash(cookie));res.setHeader('Set-Cookie','fh_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return send(200,{ok:true});}
   if(p.startsWith('/api/')) {
    if(!session)return send(401,{error:'Your session has ended. Use your private return code to reopen your cases.'});
    if(p==='/api/payments/orders'){
     if(req.method==='GET')return send(200,payments.list(session.user));
     if(req.method==='POST')return send(201,await payments.create(session.user,await read(),`http://${req.headers.host}`));
    }
    const orderRoute=p.match(/^\/api\/payments\/orders\/([a-zA-Z0-9-]+)(?:\/(check|simulate))?$/);
    if(orderRoute){
     if(orderRoute[2]==='check'&&req.method==='POST')return send(200,await payments.check(orderRoute[1],session.user));
     if(orderRoute[2]==='simulate'&&req.method==='POST')return send(200,payments.simulate(orderRoute[1],session.user,(await read()).outcome));
    }
    if(p==='/api/resources'){
     if(req.method==='GET'){const list=db.prepare('SELECT data FROM resources').all().map(r=>JSON.parse(r.data));return send(200,session.role==='owner'?list:list.filter(r=>r.active));}
     if(session.role!=='owner')return send(403,{error:'Owner access required.'});
     if(req.method==='POST'){const b=await read(),r={id:randomUUID(),active:b.active===true};for(const k of ['name','url','coverage','recordTypes','conditions','notes'])r[k]=clean(b[k]||'',2000);if(!r.name||!/^https:\/\//.test(r.url))return send(400,{error:'Enter a resource name and an HTTPS URL.'});db.prepare('INSERT INTO resources VALUES(?,?)').run(r.id,JSON.stringify(r));return send(201,r);}
    }
    if(p.startsWith('/api/resources/')&&req.method==='DELETE'){if(session.role!=='owner')return send(403,{error:'Owner access required.'});db.prepare('DELETE FROM resources WHERE id=?').run(p.split('/')[3]);return send(200,{ok:true});}
    if(p==='/api/cases'){
     if(req.method==='GET'){const rows=session.role==='owner'?db.prepare('SELECT * FROM cases ORDER BY updated DESC').all():db.prepare('SELECT * FROM cases WHERE user=? ORDER BY updated DESC').all(session.user);return send(200,rows.map(r=>({...JSON.parse(r.data),id:r.id,created:r.created,updated:r.updated,revision:r.revision})));}
     if(req.method==='POST'){const c=validateCase(await read()),id=randomUUID(),now=new Date().toISOString();c.consentDate=now;db.prepare('INSERT INTO cases VALUES(?,?,?,?,?,?)').run(id,session.user,JSON.stringify(c),now,now,1);return send(201,{...c,id,created:now,updated:now,revision:1});}
    }
    const m=p.match(/^\/api\/cases\/([^/]+)(?:\/(proposal|summary))?$/);
    if(m){const row=db.prepare('SELECT * FROM cases WHERE id=?').get(m[1]);if(!row||(row.user!==session.user&&session.role!=='owner'))return send(404,{error:'Case not found.'});let c=JSON.parse(row.data);
     if(m[2]==='summary'&&req.method==='GET')return send(200,{text:summary(c)});
     if(!m[2]&&req.method==='GET')return send(200,{...c,id:row.id,created:row.created,updated:row.updated,revision:row.revision});
     if(!m[2]&&req.method==='DELETE'){db.prepare('DELETE FROM cases WHERE id=?').run(row.id);return send(200,{ok:true});}
     if((!m[2]&&req.method==='PUT')||(m[2]==='proposal'&&req.method==='POST')){
      const body=await read();if(body.revision!==row.revision)return send(409,{error:'This case changed in another tab. Reopen it before saving again; your unsaved text remains on screen.'});
      if(m[2])c.drafts.push(propose(c));else {const consentDate=c.consentDate;c=validateCase(body);c.consentDate=consentDate;}
      const now=new Date().toISOString();db.prepare('UPDATE cases SET data=?,updated=?,revision=revision+1 WHERE id=?').run(JSON.stringify(c),now,row.id);return send(200,{...c,id:row.id,created:row.created,updated:now,revision:row.revision+1});
     }
    }
    return send(404,{error:'Not found.'});
   }
   if(req.method!=='GET'&&req.method!=='HEAD')return send(405,{error:'Method not allowed.'});
   const files={'/':'index.html','/app.js':'app.js','/journey-model.js':'journey-model.js','/journey-ui.js':'journey-ui.js','/voice.js':'voice.js','/payment-ui.js':'payment-ui.js','/styles.css':'styles.css'};
   if(!files[p])return send(404,{error:'Not found.'});
   const ext=p.split('.').pop(),type=ext==='js'?'text/javascript':ext==='css'?'text/css':'text/html';res.writeHead(200,{'Content-Type':`${type}; charset=utf-8`});res.end(readFileSync(join(root,'public',files[p])));
  }catch(e){const bad=e instanceof SyntaxError||/text|claim|source|consent|search|Progress|proposal|question|list|JSON|large|limit|URL/i.test(e.message);send(e.status||(bad?400:500),{error:e.status||bad?e.message:'Could not save your changes. Your information is still on screen; please retry.'});}
 });
 return {server,db,listen:()=>new Promise(r=>server.listen(port,'127.0.0.1',()=>r(server.address())))};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const stripeKey=process.env.STRIPE_TEST_SECRET_KEY||'';
 const app=createApp({dataDir:process.env.FH_DATA_DIR,port:Number(process.env.PORT||4317),paymentOptions:{stripeKey}});const addr=await app.listen();console.log(`Family History Organiser: http://127.0.0.1:${addr.port}`);console.log('Owner key is stored in the private data directory. Payments: '+(stripeKey?'Stripe test mode':'local demonstration only')+'. Live payments are disabled.');
}
