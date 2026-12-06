import {createRequire} from 'node:module';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createApp} from '../server.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=mkdtempSync(join(tmpdir(),'fieldnotes-voice-'));
const app=createApp({dataDir:dir,ownerKey:'voice-test-only'});const address=await app.listen();const base=`http://127.0.0.1:${address.port}`;
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{
 window.voiceCalls={start:0,abort:0,stop:0};
 window.SpeechRecognition=class{
  constructor(){window.voiceMock=this;}
  start(){window.voiceCalls.start++;this.onstart?.();}
  stop(){window.voiceCalls.stop++;this.onend?.();}
  abort(){window.voiceCalls.abort++;this.onend?.();}
 };
});
async function emit(text){await page.evaluate(text=>{const result=[{transcript:text}];result.isFinal=true;window.voiceMock.onresult?.({results:[result],resultIndex:0});},text);}
const click=async name=>page.getByRole('button',{name,exact:true}).click();
const consent=()=>page.locator('#voice-consent').check();
try{
 await page.goto(base);await click('Begin a research case →');await page.locator('[name=consent]').check();await click('Agree & begin');
 await page.getByLabel('Your research question',{exact:true}).fill('Existing fictional question');await click('Save & stay');await page.getByText('Case saved.',{exact:true}).waitFor();
 await click('Use voice for Your research question');assert.equal(await page.locator('dialog').isVisible(),true);
 await click('Start microphone');assert.equal(await page.evaluate(()=>voiceCalls.start),0,'no recognition before voice consent');
 await consent();await click('Start microphone');assert.equal(await page.evaluate(()=>voiceCalls.start),1);
 await emit('A dictated fictional detail.');assert.equal(await page.getByLabel('Your research question',{exact:true}).inputValue(),'Existing fictional question','live transcript cannot modify case');
 assert.equal(await page.getByRole('button',{name:'Add text to answer',exact:true}).isEnabled(),false,'cannot insert while listening');
 await click('Stop microphone');await page.getByLabel('Review your transcript',{exact:true}).fill('A corrected fictional detail.');await click('Add text to answer');
 assert.equal(await page.getByLabel('Your research question',{exact:true}).inputValue(),'Existing fictional question\nA corrected fictional detail.');
 await click('Save & stay');await page.getByText('Case saved.',{exact:true}).waitFor();
 const stored=await page.evaluate(async()=>await(await fetch('/api/cases')).json());assert.match(stored[0].goal,/corrected fictional detail/);assert.equal(Object.keys(stored[0]).some(k=>/audio|recording/i.test(k)),false);
 await click('Use voice for A short name for this case');await consent();await click('Start microphone');await emit('Voice title');await click('Stop microphone');await click('Add text to answer');assert.equal(await page.getByLabel('A short name for this case',{exact:true}).inputValue(),'Voice title');
 await click('Use voice for Your research question');assert.equal(await page.locator('#voice-consent').isChecked(),false,'consent resets for every use');await consent();await click('Start microphone');
 await page.evaluate(()=>window.voiceMock.onerror({error:'not-allowed'}));await page.getByText(/Microphone access was denied/).waitFor();assert.equal(await page.getByRole('button',{name:'Start microphone',exact:true}).isEnabled(),true);await click('Cancel');
 await click('Use voice for Your research question');await consent();await click('Start microphone');await emit('Discard this test transcript');await page.locator('#voice-consent').uncheck();assert.match(await page.locator('#voice-status').textContent(),/withdrawn/);assert.equal(await page.getByRole('button',{name:'Stop microphone',exact:true}).isEnabled(),false);
 page.once('dialog',d=>d.accept());await click('Cancel');assert.doesNotMatch(await page.getByLabel('Your research question',{exact:true}).inputValue(),/Discard/);
 // Feature detection must expose a usable fallback, without requesting audio.
 await page.evaluate(()=>{delete window.SpeechRecognition;Object.defineProperty(window,'webkitSpeechRecognition',{value:undefined,configurable:true});});
 await click('Use voice for Your research question');await page.getByText(/Voice input is not supported in this browser/).waitFor();assert.equal(await page.getByRole('button',{name:'Start microphone',exact:true}).isVisible(),false);
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.equal(await page.locator('dialog').evaluate(e=>e.scrollWidth<=e.clientWidth),true);
 await click('Cancel');await page.getByLabel('Your research question',{exact:true}).fill('Typing still works');assert.equal(await page.getByLabel('Your research question',{exact:true}).inputValue(),'Typing still works');
 assert.deepEqual(errors,[]);console.log('PASS: voice consent, start/stop, editable transcript, append without overwrite, save after review, title dictation, per-use consent, microphone denial, consent withdrawal, discard, unsupported-browser fallback, phone layout, and typing. Speech events were simulated; no real microphone or external transcription service was contacted.');
}finally{await browser.close();await new Promise(r=>app.server.close(r));app.db.close();rmSync(dir,{recursive:true,force:true});}
