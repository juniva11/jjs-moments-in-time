import {createRequire} from 'node:module';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createApp} from '../server.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=mkdtempSync(join(tmpdir(),'fh-payment-ui-'));const app=createApp({dataDir:dir,ownerKey:'test'});const addr=await app.listen();const browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
const click=name=>page.getByRole('button',{name,exact:true}).click();
try{
 await page.goto(`http://127.0.0.1:${addr.port}`);await click('Try payments (test only)');await click('Continue to privacy choices');await page.locator('[name=consent]').check();await click('Agree & begin');await page.getByRole('heading',{name:'Try the payment journey'}).waitFor();
 await click('Create a demonstration order');assert.equal(app.db.prepare('SELECT count(*) n FROM payment_orders').get().n,0);
 await page.locator('#payment-agree').check();await click('Create a demonstration order');await click('Simulate success');await page.getByText('Demonstration complete — no money moved',{exact:true}).waitFor();
 await page.reload();await click('Try payments (test only)');await page.getByText('Demonstration complete — no money moved',{exact:true}).waitFor();
 await page.locator('#payment-offer').selectOption('lookup-15');await page.locator('#payment-agree').check();await click('Create a demonstration order');await click('Simulate a decline');await page.getByText('Demonstration declined — no charge',{exact:true}).waitFor();
 await page.locator('#payment-agree').check();await click('Create a demonstration order');await click('Simulate cancellation');await page.getByText('Demonstration cancelled — no charge',{exact:true}).waitFor();
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.equal(app.db.prepare('SELECT count(*) n FROM cases').get().n,0);assert.deepEqual(errors,[]);
 console.log('PASS payment demo: consent, acknowledgement, success/decline/cancel, persistence, no case creation, mobile layout.');
}finally{await browser.close();await new Promise(r=>app.server.close(r));app.db.close();rmSync(dir,{recursive:true,force:true});}
