import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createPayments} from '../payments.mjs';
import {createApp} from '../server.mjs';
test('demo prices are server-owned; retries reuse orders; outcomes are isolated and terminal',async()=>{
 const db=new DatabaseSync(':memory:');try{const p=createPayments(db);const body={offer:'guided-60',requestKey:'repeat-request-12345',accepted:true,amount:1,currency:'usd'};
 const a=await p.create('alice',body,'http://localhost');const b=await p.create('alice',body,'http://localhost');assert.equal(a.id,b.id);assert.equal(a.amount,10000);assert.equal(a.currency,'aud');
 await assert.rejects(p.check(a.id,'bob'),/not found/);assert.throws(()=>p.simulate(a.id,'bob','success'),/not found/);
 assert.equal(p.simulate(a.id,'alice','decline').state,'declined');assert.equal(p.simulate(a.id,'alice','success').state,'declined');
 await assert.rejects(p.create('alice',{...body,offer:'research-5'},'http://localhost'),/different order/);
 await assert.rejects(p.create('alice',{...body,accepted:false},'http://localhost'),/Confirm/);
 await assert.rejects(p.create('alice',{...body,offer:'fake'},'http://localhost'),/available/);
 for(const [outcome,state] of [['success','demo-paid'],['cancel','cancelled']]){const o=await p.create('alice',{...body,requestKey:'other-reference-'+outcome},'http://localhost');assert.equal(p.simulate(o.id,'alice',outcome).state,state);}
 }finally{db.close();}
});
test('live keys are rejected; Stripe confirmation requires matching server-verified amount and identity',async()=>{
 const db=new DatabaseSync(':memory:');try{
 assert.throws(()=>createPayments(db,{stripeKey:'sk_live_not_allowed'}),/Live payments/);
 let session,calls=0,badAmount=false,paid=false;
 const p=createPayments(db,{stripeKey:'sk_test_fake',fetcher:async(url,options)=>{assert.ok(options.headers.Authorization.startsWith('Bearer sk_test_'));if(options.method==='POST'){calls++;const fields=new URLSearchParams(options.body);assert.equal(fields.get('line_items[0][price_data][unit_amount]'),'10000');assert.equal(fields.has('customer_email'),false);session={id:'cs_test_example',livemode:false,url:'https://checkout.stripe.com/c/pay/test',client_reference_id:fields.get('client_reference_id'),metadata:{order_id:fields.get('metadata[order_id]')},amount_total:10000,currency:'aud'};await new Promise(r=>setTimeout(r,10));}return {ok:true,json:async()=>({...session,amount_total:badAmount?1:10000,status:paid?'complete':'open',payment_status:paid?'paid':'unpaid'})};}});
 const body={offer:'guided-60',requestKey:'stripe-request-12345',accepted:true};const [a,b]=await Promise.all([p.create('alice',body,'http://localhost'),p.create('alice',body,'http://localhost')]);assert.equal(calls,1);assert.equal(a.id,b.id);
 assert.equal((await p.check(a.id,'alice')).state,'pending');assert.throws(()=>p.simulate(a.id,'alice','success'),/Only local/);
 paid=true;badAmount=true;await assert.rejects(p.check(a.id,'alice'),/did not match/);badAmount=false;assert.equal((await p.check(a.id,'alice')).state,'test-paid');assert.equal((await p.check(a.id,'alice')).state,'test-paid');
 }finally{db.close();}
});
test('provider timeout preserves retry reference and does not mark an order paid',async()=>{
 const db=new DatabaseSync(':memory:');try{let fail=true;const keys=[];const p=createPayments(db,{stripeKey:'sk_test_fake',fetcher:async(_url,options)=>{keys.push(options.headers['Idempotency-Key']);if(fail)throw new Error('timeout');return {ok:true,json:async()=>({id:'cs_test_retry',livemode:false,url:'https://checkout.stripe.com/c/pay/test'})};}});
 const body={offer:'lookup-15',requestKey:'timeout-request-12345',accepted:true};await assert.rejects(p.create('a',body,'http://localhost'),/could not be reached/);assert.equal(p.list('a')[0].state,'pending');fail=false;await p.create('a',body,'http://localhost');assert.equal(keys[0],keys[1]);assert.equal(p.list('a').length,1);
 }finally{db.close();}
});
test('HTTP payment endpoints require session and origin and never expose another participant order',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'fh-payments-'));const app=createApp({dataDir:dir,ownerKey:'test'});try{const a=await app.listen();const base=`http://127.0.0.1:${a.port}`;
 const request=(path,method='GET',data,cookie='',origin=base)=>fetch(base+'/api'+path,{method,headers:{cookie,origin,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
 assert.equal((await request('/payments/catalog')).status,200);assert.equal((await request('/payments/orders')).status,401);
 const register=async()=>{const r=await request('/start','POST',{consent:true});return r.headers.get('set-cookie').split(';')[0];};const alice=await register(),bob=await register();
 const body={offer:'guided-60',requestKey:'http-request-123456',accepted:true};assert.equal((await request('/payments/orders','POST',body,alice,'https://evil.example')).status,403);
 const created=await request('/payments/orders','POST',body,alice);assert.equal(created.status,201);const order=await created.json();assert.ok(order.id);assert.equal((await request('/payments/orders/'+order.id+'/simulate','POST',{outcome:'success'},bob)).status,404);assert.deepEqual(await (await request('/payments/orders','GET',undefined,bob)).json(),[]);
 }finally{await new Promise(r=>app.server.close(r));app.db.close();rmSync(dir,{recursive:true,force:true});}
});
