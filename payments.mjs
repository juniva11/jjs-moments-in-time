import {randomUUID} from 'node:crypto';

// Draft prices are server-owned, in AUD cents. This module cannot take live payments.
export const offers=Object.freeze([
 {id:'guided-60',name:'Guided session — 60 minutes',amount:10000,minutes:60,detail:'Learn alongside FJ. Session timing and preparation allowance still need agreement.'},
 {id:'guided-90',name:'Guided session — 90 minutes',amount:15000,minutes:90,detail:'A longer guided learning session. Availability is not reserved by this test.'},
 {id:'guided-3',name:'Guided sessions — three × 60 minutes',amount:27000,minutes:180,detail:'Draft bundle price for three guided sessions. Dates and preparation allowance still need agreement.'},
 {id:'lookup-15',name:'Research lookup — 15 minutes',amount:5000,minutes:15,detail:'A narrowly scoped lookup, including a note of what was checked. Findings are not guaranteed.'},
 {id:'lookup-30',name:'Research lookup — 30 minutes',amount:10000,minutes:30,detail:'A short research allowance, including a note of findings or unsuccessful searches.'},
 {id:'research-5',name:'Research allowance — 5 hours',amount:100000,minutes:300,detail:'Research and reporting time, with a halfway review. Scope must be agreed before real work.'},
 {id:'research-10',name:'Research allowance — 10 hours',amount:200000,minutes:600,detail:'Research and reporting time, with a halfway review. No guaranteed discovery.'}
]);
const fail=(status,message)=>Object.assign(new Error(message),{status});
export function createPayments(db,{stripeKey='',fetcher=fetch}={}){
 if(stripeKey&&!stripeKey.startsWith('sk_test_'))throw new Error('Payments accept only a Stripe test secret key. Live payments are disabled.');
 const mode=stripeKey?'stripe-test':'demo';
 db.exec(`CREATE TABLE IF NOT EXISTS payment_orders(id TEXT PRIMARY KEY,user TEXT,request_key TEXT,offer TEXT,amount INTEGER,currency TEXT,mode TEXT,state TEXT,provider_id TEXT,checkout_url TEXT,created TEXT,UNIQUE(user,request_key));`);
 const pending=new Map();
 const publicOrder=r=>({id:r.id,offer:r.offer,name:offers.find(x=>x.id===r.offer)?.name,amount:r.amount,currency:r.currency,mode:r.mode,state:r.state,created:r.created});
 const owned=(id,user)=>{const r=db.prepare('SELECT * FROM payment_orders WHERE id=? AND user=?').get(id,user);if(!r)throw fail(404,'Order not found.');return r;};
 async function stripe(path,body,key){
  let response;
  try{response=await fetcher('https://api.stripe.com/v1/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+stripeKey,...(body?{'Content-Type':'application/x-www-form-urlencoded','Idempotency-Key':key}:{})},body:body?.toString(),signal:AbortSignal.timeout(15000)});}catch{throw fail(503,'Stripe could not be reached. Your order is saved; retry the same checkout.');}
  if(!response.ok)throw fail(502,'Stripe could not complete this request. Retry or check the test configuration.');
  return response.json();
 }
 async function create(user,b,origin){
  if(b.accepted!==true)throw fail(400,'Confirm that this is a test purchase.');
  if(typeof b.requestKey!=='string'||! /^[a-zA-Z0-9-]{16,80}$/.test(b.requestKey))throw fail(400,'A valid checkout reference is required.');
  const offer=offers.find(x=>x.id===b.offer);if(!offer)throw fail(400,'Choose an available test service.');
  let r=db.prepare('SELECT * FROM payment_orders WHERE user=? AND request_key=?').get(user,b.requestKey);
  if(r&&(r.offer!==offer.id||r.mode!==mode))throw fail(409,'This checkout reference belongs to a different order.');
  if(!r){const id=randomUUID();db.prepare('INSERT INTO payment_orders VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(id,user,b.requestKey,offer.id,offer.amount,'aud',mode,'pending',null,null,new Date().toISOString());r=owned(id,user);}
  if(mode==='demo'||r.checkout_url||r.state!=='pending')return {...publicOrder(r),url:r.state==='pending'?r.checkout_url:null};
  // Stable provider idempotency prevents double sessions on retries and lost responses.
  if(!pending.has(r.id))pending.set(r.id,(async()=>{
   const params=new URLSearchParams({mode:'payment','payment_method_types[0]':'card','adaptive_pricing[enabled]':'false','line_items[0][quantity]':'1','line_items[0][price_data][currency]':'aud','line_items[0][price_data][unit_amount]':String(r.amount),'line_items[0][price_data][product_data][name]':'TEST ONLY — '+offer.name,client_reference_id:r.id,'metadata[order_id]':r.id,success_url:origin+'/?payment_order='+r.id,cancel_url:origin+'/?payment_order='+r.id+'&checkout_cancelled=1'});
   const s=await stripe('checkout/sessions',params,r.id);
   if(s.livemode!==false||!s.id?.startsWith('cs_test_')||!s.url?.startsWith('https://checkout.stripe.com/'))throw fail(502,'Unexpected checkout response; no checkout was opened.');
   db.prepare('UPDATE payment_orders SET provider_id=?,checkout_url=? WHERE id=?').run(s.id,s.url,r.id);
  })().finally(()=>pending.delete(r.id)));
  await pending.get(r.id);r=owned(r.id,user);return {...publicOrder(r),url:r.checkout_url};
 }
 async function check(id,user){let r=owned(id,user);
  if(r.mode==='stripe-test'&&r.provider_id&&r.state==='pending'){
   if(!stripeKey)throw fail(503,'Reconnect the same Stripe test account to verify this order.');
   const s=await stripe('checkout/sessions/'+encodeURIComponent(r.provider_id));
   if(s.livemode!==false||s.id!==r.provider_id||s.client_reference_id!==r.id||s.metadata?.order_id!==r.id||s.amount_total!==r.amount||s.currency!==r.currency)throw fail(502,'The payment details did not match this order.');
   const state=s.payment_status==='paid'&&s.status==='complete'?'test-paid':s.status==='expired'?'expired':'pending';
   db.prepare('UPDATE payment_orders SET state=? WHERE id=?').run(state,r.id);r=owned(id,user);
  }
  return publicOrder(r);
 }
 function simulate(id,user,outcome){const r=owned(id,user);if(r.mode!=='demo')throw fail(403,'Only local demonstration orders can be simulated.');if(!['success','decline','cancel'].includes(outcome))throw fail(400,'Choose a demonstration outcome.');if(r.state!=='pending')return publicOrder(r);const state={success:'demo-paid',decline:'declined',cancel:'cancelled'}[outcome];db.prepare('UPDATE payment_orders SET state=? WHERE id=? AND state=?').run(state,id,'pending');return publicOrder(owned(id,user));}
 return {mode,create,check,simulate,list:user=>db.prepare('SELECT * FROM payment_orders WHERE user=? ORDER BY created DESC').all(user).map(publicOrder)};
}
