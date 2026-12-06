import {createRequire} from 'node:module';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createApp} from '../server.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=mkdtempSync(join(tmpdir(),'fieldnotes-services-'));const app=createApp({dataDir:dir,ownerKey:'test'});const addr=await app.listen();
const browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage();
const click=name=>page.getByRole('button',{name,exact:true}).click();
try{
 await page.goto(`http://127.0.0.1:${addr.port}`);await click('View help options & prices');await page.getByRole('heading',{name:'A little guidance, or a helping hand.'}).waitFor();assert.equal(await page.getByText('AUD 100/hour',{exact:true}).count(),1);assert.equal(await page.getByText('AUD 200/hour',{exact:true}).count(),1);assert.equal(app.db.prepare('SELECT count(*) n FROM cases').get().n,0);
 await page.getByRole('button',{name:'Prepare a brief for this support',exact:true}).first().click();await click('Agree & begin');assert.equal(await page.locator('#consent').count(),1);await page.locator('[name=consent]').check();await click('Agree & begin');
 await page.getByRole('heading',{name:'Tell FJ what would help.'}).waitFor();await page.getByLabel('What would you like to find out?',{exact:true}).fill('Fictional question for a consultation');await page.getByLabel('What do you know or what have you already tried? (optional)',{exact:true}).fill('Checked fictional records without a match');await page.getByLabel('Where are you stuck, or what would you like FJ to help with? (optional)',{exact:true}).fill('Help deciding which source to check next');await click('Save my preparation brief');
 await page.locator('#summary').filter({hasText:'Fictional question for a consultation'}).waitFor();const text=await page.locator('#summary').textContent();assert.match(text,/Free discovery call/);assert.match(text,/Checked fictional records/);assert.match(text,/Help deciding which source/);
 await click('Help from FJ & prices');await page.getByRole('button',{name:'Prepare a brief for this support',exact:true}).nth(1).click();assert.equal(await page.getByLabel('What would you like to find out?',{exact:true}).inputValue(),'Fictional question for a consultation');await click('Save my preparation brief');await page.locator('#summary').filter({hasText:'You research, I guide'}).waitFor();assert.equal(app.db.prepare('SELECT count(*) n FROM cases').get().n,1);
 await click('Help from FJ & prices');await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 console.log('PASS: direct service route, unconfirmed prices, consent, short preparation form, situation summary, existing-case reuse, service change, no duplicate case, mobile layout.');
}finally{await browser.close();await new Promise(r=>app.server.close(r));app.db.close();rmSync(dir,{recursive:true,force:true});}
