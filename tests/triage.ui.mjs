import {createRequire} from 'node:module';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createApp} from '../server.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=mkdtempSync(join(tmpdir(),'fieldnotes-triage-'));
const app=createApp({dataDir:dir,ownerKey:'test-only'});const addr=await app.listen();
const browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
const click=name=>page.getByRole('button',{name,exact:true}).click();
try{
 await page.goto(`http://127.0.0.1:${addr.port}`);await click('I’m new or not sure where to begin');await page.getByRole('heading',{name:'You can begin with what you know.'}).waitFor();assert.equal(app.db.prepare('SELECT count(*) n FROM cases').get().n,0);
 for(let step=1;step<7;step++){await click('Next step');await page.locator('button[data-learn-step="'+step+'"][aria-current="step"]').waitFor();assert.equal(await page.locator('#lesson-title').textContent(),['','Add the people closest to you','Choose one person to focus on','Gather what you already have at home','Look in the right places','Preserve the story properly','Continue on your own — or get help'][step]);}
 await click('Previous step');await page.locator('button[data-learn-step="5"][aria-current="step"]').waitFor();await page.locator('button[data-learn-step="0"]').click();await page.locator('#lesson-title').filter({hasText:'Start with yourself'}).waitFor();assert.equal(app.db.prepare('SELECT count(*) n FROM cases').get().n,0);
 await click('View help options & prices');await page.getByRole('heading',{name:'A little guidance, or a helping hand.'}).waitFor();await click('Help me get started');
 await click('Help me choose a question');await click('Agree & begin');assert.equal(await page.locator('#consent').count(),1);await page.locator('[name=consent]').check();await click('Agree & begin');
 await click('Go straight to my case brief');await page.locator('#summary').filter({hasText:'I am not sure what to research yet.'}).waitFor();assert.match(await page.locator('#summary').textContent(),/Unknown/);
 await page.locator('.steps button[data-stage="0"]').click();await page.getByLabel('Your research question',{exact:true}).fill('A specific fictional question');await click('Save & stay');await page.getByText('Case saved.',{exact:true}).waitFor();
 await click('Help me get started');await page.getByRole('heading',{name:'You can begin with what you know.'}).waitFor();await click('Return to my case');assert.equal(await page.getByLabel('Your research question',{exact:true}).inputValue(),'A specific fictional question');
 await page.locator('button[data-action=home]').click();await click('I have a question to explore');await page.locator('[name=consent]').check();await click('Agree & begin');await click('Go straight to my case brief');await page.locator('#summary').filter({hasText:'I am not sure what to research yet.'}).waitFor();
 await page.setViewportSize({width:390,height:844});await click('Help me get started');await page.getByRole('heading',{name:'You can begin with what you know.'}).waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);console.log('PASS: beginner route without account, consent gate, starter question, empty-case jump to brief, unknowns, back navigation, guide/resume without loss, specific-question route, phone layout.');
}finally{await browser.close();await new Promise(r=>app.server.close(r));app.db.close();rmSync(dir,{recursive:true,force:true});}
