export const journeySteps=['Start with yourself','Add the people closest to you','Choose one person','Gather clues at home','Look in the right places','Preserve the story','Choose your next step'];
const q=(id,step,label,help='',choices=null)=>({id,step,label,help,choices});
export const journeyQuestions=[
 q('selfName',0,'What name would you like to use for yourself?','Use your full name, everyday name, or initials. You can leave out private details.'),
 q('selfBirth',0,'When were you born?','A date, year, or approximate period is enough. You can skip this.'),
 q('selfPlace',0,'Where were you born?','A town, region, or country is enough.'),
 q('checkSelf',0,'Does this look right for you so far?'),
 q('relativeName',1,'Who is one parent, carer, or family figure you want to include?','Use a name or what you call them. Choose whoever feels right for your family.'),
 q('living',1,'Does this case include someone who is living, or may still be living?','This includes you. The app organises what you share; it does not locate or contact people. Use initials or general places if you prefer.',['Yes','No','Not sure']),
 q('relativeBirth',1,'What do you know about their birth?','A date or approximate year and place are useful. Unknown details are welcome.'),
 q('siblings',1,'Would you like to include brothers or sisters?','This can include half-siblings or step-siblings.',['Yes','No','Not sure']),
 q('siblingNames',1,'What names would you like to add?','Add up to three names or descriptions, one per line. More family connections can be added later.'),
 q('checkFamily',1,'Does this look right for the people closest to you?'),
 q('focus',2,'Who would you like to focus on first?','Pick one person and one question. You can change your focus later.','people'),
 q('otherFocus',2,'What is the name or description of that person?'),
 q('question',2,'What would you like to find or understand about them?','For example: “I would like to learn where Grandma was born.”'),
 q('checkFocus',2,'Is this the question you want to explore?'),
 q('clueType',3,'What kind of clue do you have?','Choose one for now. You can add another shortly.',['Someone told me','A document or certificate','A photograph','Something I found online','An idea or family story','Not sure']),
 q('clueText',3,'Tell me about that clue in a few words.','Describe what you have or what someone told you. Uploads are not available yet; keep the original safely.'),
 q('clueBasis',3,'How would you describe this clue?','Having a source does not prove a relationship. Keep the source and your interpretation separate.',['Recorded in a source','Family or oral history','An idea to check','Not sure']),
 q('clueSource',3,'Where did this clue come from?','Add who told you, a document title, a link or reference, and when you checked it. It is okay if the source is unknown.'),
 q('moreClues',3,'Would you like to add another clue?','Up to 20 clues can be recorded in this beginner journey.',['Yes','No — continue']),
 q('country',4,'Which country or place matters most for this search?','Records are organised by place and time. An approximate place is a useful beginning.'),
 q('searched',4,'Have you already searched anywhere online?','Select one place and describe other searches in your notes later.',['Not yet','FamilySearch','Ancestry','Trove / newspapers','Government birth, marriage or death records','Somewhere else','Not sure']),
 q('nextSearch',4,'What would you like to try next?','Family-history sites can help find names; newspapers can add stories; civil records may document births, marriages or deaths. Check the collection’s dates, places and access costs. This app does not perform the search.',['A family-history name search','A newspaper search','Civil birth, marriage or death indexes','I would like an explanation first','Skip for now']),
 q('searchResult',4,'If you tried a search, what happened?','A search that finds nothing is still useful to record.',['Found something useful','Found nothing','Too many results','I did not search yet','Not sure']),
 q('searchNotes',4,'What did you search or open?','Include the collection, search terms, years, link or reference, and result. Skip if you have not searched.'),
 q('known',5,'What is one thing you have learned about this person?','It can be a possibility you are still checking. Describe uncertainty in your own words.'),
 q('knownFrom',5,'Where did that information come from?','A memory, document or photograph can be useful, but none establishes a relationship by itself.',['Memory / relative','Home document','Website or database','Photograph','Not sure']),
 q('sourceNote',5,'What source details would you like to keep?','For example: a title, who keeps the original, website link, record reference, or date checked.'),
 q('unknowns',5,'What do you still not know?'),
 q('memoryWanted',5,'Would you like to describe a memory or photograph?','You can save a description and caption as text. Photo uploads and albums are coming later.',['Yes','Not now']),
 q('caption',5,'What memory or photograph would you like to describe?','Add who or what is shown, a date or place if known, and who shared it. Ask permission before sharing someone else’s story.'),
 q('checkStory',5,'Does your story note look right?'),
 q('preference',6,'What would you like to do next?','These choices prepare your next step. They do not book a service or take payment.',['Keep going myself','Explore guided sessions','Request research assistance','Explore a free discovery call','Save and finish later']),
 q('extra',6,'Is there anything else you would like FJ to know?','Optional. Share the help you want, timing, budget, or anything you would prefer to discuss privately.'),
 q('checkFinish',6,'Ready to review your case brief?')
];
const answerKeys=journeyQuestions.filter(q=>!q.id.startsWith('check')).map(q=>q.id);
export const emptyJourney=()=>({version:1,cursor:'selfName',answers:{},clues:[],mapped:{},applied:{},finished:false});
export function validateJourney(input){
 if(input==null)return null;
 if(typeof input!=='object'||Array.isArray(input))throw new Error('Beginner journey must contain valid text answers.');
 const clean=(v,max=12000)=>{if(typeof v!=='string'||v.length>max)throw new Error('Beginner answer exceeds the text limit.');return v.trim();};
 const result=emptyJourney();result.cursor=journeyQuestions.some(q=>q.id===input.cursor)?input.cursor:'selfName';result.finished=input.finished===true;
 for(const key of answerKeys)if(input.answers?.[key]!==undefined)result.answers[key]=clean(input.answers[key]);
 if(input.clues!==undefined&&(!Array.isArray(input.clues)||input.clues.length>20))throw new Error('Beginner clues list is too large.');
 result.clues=(input.clues||[]).map(x=>Object.fromEntries(['type','text','basis','source'].map(k=>[k,clean(x?.[k]||'')])));
 if(result.clues.length+(result.answers.clueText?1:0)>20)throw new Error('The beginner clues list can contain at most 20 clues.');
 if(result.answers.siblingNames?.split('\n').filter(s=>s.trim()).length>3)throw new Error('The sibling list can contain up to three names here; add more in case notes later.');
 for(const key of ['goal','people','dates','places','help','assistance','title'])if(input.mapped?.[key]!==undefined)result.mapped[key]=clean(input.mapped[key]);
 for(const [key,value] of Object.entries(input.applied||{})){if(!/^journey-(clue-\d{1,2}|known|search)$/.test(key))continue;result.applied[key]=clean(value,60000);}
 return result;
}
export function visibleQuestions(j){const a=j.answers;return journeyQuestions.filter(q=>!(q.id==='siblingNames'&&a.siblings!=='Yes')&&!(q.id==='otherFocus'&&a.focus!=='Someone else')&&!(q.id==='caption'&&a.memoryWanted!=='Yes')&&!(q.id==='extra'&&!['Explore guided sessions','Request research assistance','Explore a free discovery call'].includes(a.preference)));}
export function focusName(j){return j.answers.focus==='Someone else'?j.answers.otherFocus:j.answers.focus;}
export function allClues(j){return [...j.clues,...(j.answers.clueText?[{type:j.answers.clueType||'',text:j.answers.clueText,basis:j.answers.clueBasis||'',source:j.answers.clueSource||''}]:[])];}
export function projectJourney(c){
 const j=c.beginner;if(!j)return;const a=j.answers;
 const values={goal:a.question,people:focusName(j),dates:a.focus===a.selfName?a.selfBirth:a.focus===a.relativeName?a.relativeBirth:'',places:a.country,help:a.extra,assistance:{'Explore guided sessions':'You research, I guide','Request research assistance':'I research for you','Explore a free discovery call':'Free discovery call','Keep going myself':'Continue independently'}[a.preference]};
 for(const [key,value] of Object.entries(values))if(value&&(!c[key]||c[key]===j.mapped[key]||/^I am not sure what to research yet/.test(c[key]))){c[key]=value;j.mapped[key]=value;}
 if(!c.goal)c.goal='I am not sure what to research yet. I would like help choosing a family-history question.';
 if(!c.title||c.title===j.mapped.title){c.title=c.goal.slice(0,80);j.mapped.title=c.title;}
 if(a.living==='Yes'||a.living==='Not sure')c.living=true;
 // Update only records that still match the previous generated version. Manual edits win.
 j.applied||={};
 const desired=new Set();
 const upsert=(list,record)=>{desired.add(record.id);const existing=list.find(x=>x.id===record.id),signature=x=>JSON.stringify(Object.fromEntries(Object.keys(record).map(k=>[k,x[k]])));if(!existing){list.push(record);j.applied[record.id]=signature(record);}else if(signature(existing)===j.applied[record.id]){Object.assign(existing,record);j.applied[record.id]=signature(record);}};
 allClues(j).forEach((clue,i)=>{if(!clue.text)return;const category=clue.basis==='Recorded in a source'?'Documented information':clue.basis==='Family or oral history'?'Family or oral history':clue.basis==='An idea to check'?'Hypothesis':'Unknown';upsert(c.claims,{id:'journey-clue-'+i,statement:clue.text,category,source:clue.source||'',sourceMissing:category==='Documented information'&&!clue.source});});
 if(a.known)upsert(c.claims,{id:'journey-known',statement:a.known,category:a.knownFrom==='Memory / relative'?'Family or oral history':a.sourceNote&&['Home document','Website or database','Photograph'].includes(a.knownFrom)?'Documented information':'Unknown',source:a.sourceNote||'',sourceMissing:false});
 if(['Found something useful','Found nothing','Too many results'].includes(a.searchResult))upsert(c.searches,{id:'journey-search',repository:a.searched&&!['Not yet','Not sure'].includes(a.searched)?a.searched:'Collection not recorded',names:focusName(j)||'',place:a.country||'',status:a.searchResult==='Found something useful'?'Found':a.searchResult==='Found nothing'?'Not found':'Unclear',result:a.searchNotes||a.searchResult});
 for(const id of Object.keys(j.applied)){if(desired.has(id))continue;let old;try{old=JSON.parse(j.applied[id]);}catch{continue;}for(const key of ['claims','searches'])c[key]=c[key].filter(record=>record.id!==id||JSON.stringify(Object.fromEntries(Object.keys(old).map(k=>[k,record[k]])))!==j.applied[id]);delete j.applied[id];}
}
export function journeySuggestion(c){const a=c.beginner?.answers;if(!a)return null;
 if(a.preference==='Keep going myself')return 'Continue with the DIY guide or one small search. You can ask for help whenever you want.';
 if(a.preference==='Explore a free discovery call'||!a.preference||a.preference==='Save and finish later')return 'A short discovery conversation could help clarify your question when you are ready. No booking has been made.';
 if(a.preference==='Explore guided sessions')return 'Guided support may suit your preference to learn alongside FJ. FJ can help you choose an appropriate session.';
 if(!a.question||!focusName(c.beginner)||!a.country)return 'FJ should first review your question and missing details before suggesting a research allowance.';
 return 'FJ can review whether this fits a short lookup or a larger research allowance. Your answers do not establish the difficulty or select a paid package automatically.';
}
export function journeySummary(j){if(!j)return '';const a=j.answers;const labels=Object.fromEntries(journeyQuestions.map(q=>[q.id,q.label]));const omit=new Set(['clueType','clueText','clueBasis','clueSource','moreClues','focus','otherFocus','siblings','memoryWanted']);return ['BEGINNER JOURNEY — USER NOTES (NOT VERIFIED)',...Object.entries(a).filter(([k,v])=>v&&!omit.has(k)).flatMap(([k,v])=>[labels[k]||k,v]),'Focus person',focusName(j)||'Unknown','Home clues',...allClues(j).map((c,i)=>`${i+1}. ${c.text}\nType: ${c.type||'Unknown'}\nBasis: ${c.basis||'Unknown'}\nSource: ${c.source||'Not supplied'}`),'A source or family memory does not by itself prove a fact or relationship.'].join('\n');}
