import { randomUUID } from 'node:crypto';
import {validateJourney,journeySummary,journeySuggestion} from './public/journey-model.js';
export const categories = ['Documented information','Family or oral history','Hypothesis','Conflict','Unknown'];
export const statuses = ['Found','Not found','Unclear'];
export function clean(value, max=12000) { if(typeof value !== 'string' || value.length>max) throw new Error('Use text within the field length limit.'); return value.trim(); }
function fields(value, keys) { const result={}; for(const k of keys) result[k]=clean(value[k]??''); return result; }
export function validateCase(input) {
  if(!input || input.consent!==true) throw new Error('Confirm the privacy consent before saving a case.');
  const c=fields(input,['title','goal','outcome','people','variants','relationship','dates','places','context','help','assistance']);
  if(!c.goal) throw new Error('Enter your research question, or say you are not sure yet.');
  c.title=c.title||c.goal.slice(0,80); c.living=!!input.living; c.consent=true;
  c.beginner=validateJourney(input.beginner);
  c.stage=Number.isInteger(input.stage)?Math.max(0,Math.min(9,input.stage)):0;
  for(const list of ['claims','searches','progress','drafts']) if(!Array.isArray(input[list])||input[list].length>500) throw new Error(`The ${list} list is invalid or too large.`);
  c.claims=input.claims.map(x=>{
    const claim=fields(x,['statement','category','source','sourceType','repository','reference','url','accessDate','location','transcription','confidence']);
    if(!claim.statement||!categories.includes(claim.category)) throw new Error('Every claim needs a statement and an evidence category.');
    claim.sourceMissing=!!x.sourceMissing;
    if(claim.category===categories[0]&&!claim.source&&!claim.sourceMissing) throw new Error('Documented information needs source details or “source details not available yet”.');
    if(claim.url&&!/^https?:\/\//i.test(claim.url)) throw new Error('Source URLs must begin with https:// or http://.');
    return {...claim,id:clean(x.id||randomUUID(),100)};
  });
  c.searches=input.searches.map(x=>{const s=fields(x,['repository','collection','names','place','dates','filters','date','result','status']);if(!statuses.includes(s.status)||!s.repository||!s.result)throw new Error('A search needs a repository, result description, and result status.');return {...s,id:clean(x.id||randomUUID(),100)};});
  c.progress=input.progress.map(x=>{const p=fields(x,['action','result','status','category','source','unknowns','notes','date']);if(!p.action||!p.result||!statuses.includes(p.status)||!categories.includes(p.category))throw new Error('Progress needs an action, result, status, and evidence category.'); if(p.category===categories[0]&&!p.source)throw new Error('Add source details or write “Source details not available yet”.');return {...p,id:clean(x.id||randomUUID(),100)};});
  c.drafts=input.drafts.map(x=>{const d=fields(x,['action','reason','seek','record','disposition','date','version']);if(!['Proposed','Accepted','Edited','Rejected'].includes(d.disposition)||!d.action||!d.reason||!d.seek||!d.record)throw new Error('A proposal needs an action, reason, information to seek, and result to record.');return {...d,id:clean(x.id||randomUUID(),100)};});
  return c;
}
const missing=s=>!s||/^(i (don.?t know|am not sure)|unknown|not applicable|not sure)/i.test(s.trim());
export function propose(c) {
  const gaps=[['goal','research question'],['people','person or people relevant to your question'],['places','place or region'],['dates','approximate date or period']];
  let action,reason,seek;
  const gap=gaps.find(([k])=>missing(c[k]));
  if(gap) {action=`Clarify the ${gap[1]} using information you already have.`;reason=`Your ${gap[1]} is missing or marked uncertain. This limits a focused search.`;seek=`One useful detail about the ${gap[1]}, or a note that it remains unknown.`;}
  else if(c.progress.at(-1)?.unknowns) {action='Review the new unknowns from your latest progress update.';reason='Your latest result introduced an unresolved question that should inform the next search.';seek=c.progress.at(-1).unknowns;}
  else if(c.claims.some(x=>x.category==='Conflict')||c.progress.some(x=>x.category==='Conflict')) {action='Compare the sources behind one recorded conflict, keeping both versions visible.';reason='Your case contains conflicting information; neither version has been selected as true.';seek='The wording, origin, and date of each available source, and what remains unresolved.';}
  else if(!c.claims.length&&!c.progress.length) {action='Record one relevant statement you already know and where it came from.';reason='No evidence statements have been recorded yet.';seek='A statement, its evidence category, and any available source details.';}
  else if(c.claims.some(x=>x.category===categories[0]&&x.sourceMissing)) {action='Recover the source details for one documented statement.';reason='At least one documented statement has no source details yet.';seek='The source description and reference, or a note that the source remains unavailable.';}
  else if(!c.searches.length&&!c.progress.length) {action='Record what has already been searched for this question.';reason='There is no previous research log, so a new search could duplicate work.';seek='Where you searched, terms used, and whether the result was found, not found, or unclear. If none, record that no searches have been made.';}
  else {action='Review one existing source or search result for a detail relevant to your question that has not yet been recorded.';reason=c.progress.length?'Your progress is saved. Reviewing the latest result can identify a gap before repeating a search.':'Your evidence and previous searches are recorded; reviewing an existing result may expose a useful gap.';seek='One relevant detail, source limitation, or unresolved question. If there is none, record that no additional detail was found.';}
  return {id:randomUUID(),action,reason,seek,record:'Record what you tried, the source or search details, and a found, not found, or unclear result. Preserve any uncertainty.',disposition:'Proposed',date:new Date().toISOString(),version:'Transparent rules 1.0'};
}
export function summary(c) {
 const lines=['FAMILY HISTORY • CASE BRIEF',c.title,'','Research question',c.goal,'Desired outcome',c.outcome||'Unknown','',...['people','relationship','variants','dates','places','context'].flatMap(k=>[k[0].toUpperCase()+k.slice(1),c[k]||'Unknown'])];
 for(const cat of categories){lines.push('',cat);const entries=c.claims.filter(x=>x.category===cat); lines.push(...(entries.length?entries.map(x=>`${x.statement}\nSource: ${x.source|| (x.sourceMissing?'Source details not available yet':'Not supplied')}\n${['sourceType','repository','reference','url','accessDate','location','transcription','confidence'].filter(k=>x[k]).map(k=>`${k}: ${x[k]}`).join('\n')}`):['None recorded.']));}
 lines.push('','Searches attempted',...c.searches.map(s=>Object.entries(s).filter(([k,v])=>k!=='id'&&v).map(([k,v])=>`${k}: ${v}`).join('\n')),'','Progress updates',...c.progress.map(s=>Object.entries(s).filter(([k,v])=>k!=='id'&&v).map(([k,v])=>`${k}: ${v}`).join('\n')),'','Proposed next steps — proposals for review',...c.drafts.map(d=>`${d.date} • ${d.disposition} • ${d.version}\n${d.action}\nWhy: ${d.reason}\nSeek: ${d.seek}\nRecord: ${d.record}`),'','Professional help (optional)',c.help||'No professional help requested.',c.assistance||'Assistance type not selected.','Another specialist or resource may be more appropriate; no professional has accepted this case.','','Resource: no resource has been selected.','Attaching a source does not prove a claim. Proposals are not facts, conclusions, or guarantees.');
 if(c.beginner)lines.push('',journeySummary(c.beginner),'','Support suggestion for FJ to review',journeySuggestion(c)||'No preference recorded.');
 return lines.join('\n');
}
