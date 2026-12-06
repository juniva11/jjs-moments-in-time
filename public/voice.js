// Dictation is opt-in. Only a user-reviewed transcript enters the case form.
let dialog, recognition, target, active=false, stopped=false, timer, previousFocus;
const speechAPI=()=>window.SpeechRecognition||window.webkitSpeechRecognition;
const q=s=>dialog.querySelector(s);
function status(message){q('#voice-status').textContent=message;}
function idle(){active=false;clearTimeout(timer);q('#voice-start').disabled=false;q('#voice-stop').disabled=true;q('#voice-transcript').readOnly=false;q('#voice-add').disabled=!q('#voice-transcript').value.trim();}
function abort(){clearTimeout(timer);const old=recognition;recognition=null;active=false;if(old){old.onstart=old.onresult=old.onerror=old.onend=null;try{old.abort();}catch{}}}
function close(){abort();dialog.close();target=null;previousFocus?.focus();}
function discard(){if(q('#voice-transcript').value.trim()&&!confirm('Discard this unsaved transcript?'))return;close();}
function createDialog(){
 if(dialog)return;
 dialog=document.createElement('dialog');dialog.className='voice-dialog';dialog.setAttribute('aria-labelledby','voice-title');
 dialog.innerHTML=`<div class="eyebrow">Optional voice input</div><h2 id="voice-title">Dictate an answer</h2><p id="voice-field"></p><div id="voice-supported"><p id="voice-privacy">Your browser may send audio to an external speech service. This app saves only the text you review and add, not audio.</p><details><summary>Voice privacy and browser help</summary><p>The speech provider’s privacy and retention terms apply. Dictate only information you are comfortable sending. You can type instead at any time. Voice input has been confirmed working in Google Chrome; Brave may report a speech-service connection error.</p></details><label class="check"><input id="voice-consent" type="checkbox"><span>I agree to use my browser’s speech service, including possible external audio processing.</span></label><div class="field"><label for="voice-language">Spoken language</label><select id="voice-language"><option value="en-AU">English (Australia)</option><option value="en-GB">English (United Kingdom)</option><option value="en-US">English (United States)</option><option value="en-CA">English (Canada)</option><option value="en-NZ">English (New Zealand)</option></select></div><div class="actions"><button id="voice-start" type="button" class="primary">Start microphone</button><button id="voice-stop" type="button" disabled>Stop microphone</button></div></div><p id="voice-status" class="callout" role="status" aria-live="polite">The microphone is off.</p><div id="voice-review"><div class="field"><label for="voice-transcript">Review your transcript</label><textarea id="voice-transcript" maxlength="12000" rows="6" aria-describedby="voice-review-help"></textarea><small id="voice-review-help">Check names, places, and dates carefully. You can edit this text before adding it. It will be appended to your existing answer.</small></div></div><div class="actions between"><button id="voice-discard" type="button">Cancel</button><button id="voice-add" type="button" class="primary" disabled>Add text to answer</button></div>`;
 document.body.append(dialog);
 q('#voice-start').onclick=start;
 q('#voice-stop').onclick=()=>{stopped=true;q('#voice-stop').disabled=true;status('Stopping the microphone…');try{recognition?.stop();}catch{abort();idle();status('Microphone stopped. Review your transcript.');}clearTimeout(timer);if(active)timer=setTimeout(()=>{abort();idle();status('Microphone stopped. Review any captured text before adding it.');},3000);};
 q('#voice-consent').onchange=()=>{if(!q('#voice-consent').checked&&active){abort();idle();status('Microphone stopped because voice consent was withdrawn. Review or discard any captured text.');}};
 q('#voice-discard').onclick=discard;
 dialog.addEventListener('cancel',e=>{e.preventDefault();discard();});
 q('#voice-transcript').addEventListener('input',()=>{q('#voice-add').disabled=active||!q('#voice-transcript').value.trim();});
 q('#voice-add').onclick=()=>{
  if(active||!target?.isConnected)return;
  const text=q('#voice-transcript').value.trim();if(!text)return;
  const next=target.value.trimEnd()+(target.value.trim()?(target.tagName==='TEXTAREA'?'\n':' '):'')+text;
  if(target.maxLength>0&&next.length>target.maxLength){status(`This answer would exceed ${target.maxLength} characters. Shorten the transcript before adding it.`);q('#voice-transcript').focus();return;}
  const field=target;field.value=next;field.setCustomValidity('');close();field.dispatchEvent(new Event('input',{bubbles:true}));field.focus();
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active){abort();idle();status('Microphone stopped because you left this page. Review any captured text, or start again.');}});
 window.addEventListener('pagehide',abort);
 window.addEventListener('beforeunload',e=>{if(dialog.open&&(active||q('#voice-transcript').value.trim())){e.preventDefault();e.returnValue='';}});
}
function start(){
 const consent=q('#voice-consent');if(!consent.checked){status('Confirm the voice-processing consent before starting the microphone.');consent.focus();return;}
 const Speech=speechAPI();if(!Speech){status('Voice input is unavailable in this browser. Continue typing, or open this app in a browser with speech recognition.');return;}
 abort();stopped=false;
 const prior=q('#voice-transcript').value.trim();let endedWithError=false;
 try{
  recognition=new Speech();const r=recognition;r.lang=q('#voice-language').value;r.continuous=true;r.interimResults=true;r.maxAlternatives=1;
  active=true;q('#voice-transcript').readOnly=true;q('#voice-start').disabled=true;q('#voice-stop').disabled=false;q('#voice-add').disabled=true;
  status('Waiting for microphone permission… Allow microphone access in your browser to continue.');
  r.onstart=()=>{if(r!==recognition)return;status('Listening… Speak your answer, then choose Stop microphone.');};
  r.onresult=e=>{if(r!==recognition)return;let text='';for(let i=0;i<e.results.length;i++)text+=e.results[i][0].transcript+' ';q('#voice-transcript').value=(prior+(prior?'\n':'')+text.trim()).slice(0,12000);};
  r.onerror=e=>{if(r!==recognition)return;endedWithError=true;const messages={'not-allowed':'Microphone access was denied. Allow microphone access in your browser settings, then try again. You can still type.','service-not-allowed':'This browser’s speech service is unavailable. Continue typing or try another browser.','audio-capture':'No microphone was available. Check that a microphone is connected and permitted.','network':'The speech service could not connect. Check your connection or continue typing.','no-speech':'No speech was detected. Try again, or type your answer.','language-not-supported':'This spoken language is not supported by the browser’s speech service. Try another language setting.','aborted':'Microphone stopped. Your existing answer is unchanged.'};status(messages[e.error]||'Voice input could not finish. Review any captured text, or continue typing.');abort();idle();};
  r.onend=()=>{if(r!==recognition)return;recognition=null;idle();if(!endedWithError)status(q('#voice-transcript').value.trim()?'Microphone stopped. Review and edit your transcript, then add it to your answer.':stopped?'Microphone stopped. No transcript was captured.':'No transcript was captured. Try again, or type your answer.');};
  r.start();timer=setTimeout(()=>{if(r!==recognition)return;abort();idle();status('Microphone stopped after 90 seconds. Review any captured text. You can start again to add more.');},90000);
 }catch{abort();idle();status('The microphone could not start. Check browser permissions, or continue typing.');}
}
function open(field,button){
 createDialog();abort();target=field;previousFocus=button;
 q('#voice-title').textContent='Dictate an answer';q('#voice-field').textContent=field.labels?.[0]?.textContent||'Your answer';q('#voice-consent').checked=false;q('#voice-transcript').value='';
 const lang=navigator.language;const choices=[...q('#voice-language').options].map(x=>x.value);q('#voice-language').value=choices.includes(lang)?lang:'en-US';
 const supported=!!speechAPI();q('#voice-supported').hidden=!supported;q('#voice-review').hidden=!supported;q('#voice-add').hidden=!supported;
 idle();status(supported?'The microphone is off. Nothing is sent until you consent and start.':'Voice input is not supported in this browser. You can keep typing, use your device’s keyboard dictation, or open this app in a browser with speech recognition.');dialog.showModal();
}
export function mountVoice(root){
 if(dialog?.open)close();
 for(const field of root.querySelectorAll('#caseform textarea, #caseform input[type="text"]')){
  const button=document.createElement('button');button.type='button';button.className='voice-button';button.textContent='Use voice';button.setAttribute('aria-label',`Use voice for ${field.labels?.[0]?.textContent||'this answer'}`);button.setAttribute('aria-haspopup','dialog');button.onclick=()=>open(field,button);field.closest('.field').append(button);
 }
}
