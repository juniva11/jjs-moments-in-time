# Validation record

Executed on 20 September 2026 with Node.js 24.19.0 and headless Microsoft Edge through Playwright. Tests used isolated temporary SQLite databases and fictional records. Test databases were removed after each run.

## Results

- All runtime JavaScript syntax checks passed.
- **14 server/domain tests passed; 0 failed.**
- **Full browser workflow passed**, with no browser script errors.
- Desktop home/proposal and phone review screenshots were visually inspected. Text, spacing, controls, and case categories were readable.

Server/domain coverage:

1. Consent is mandatory and malformed case input is rejected.
2. Documented claims require source details or an explicit missing-source marker; unsafe URL protocols are rejected.
3. Unknown and not-applicable paths produce a single cautious clarification proposal.
4. Conflicting evidence remains unresolved and visible.
5. A second participant cannot list, read, change, copy/print-data, generate for, or delete another participant's cases, nor administer resources.
6. A private return code restores a saved case and search details; locking invalidates the session.
7. Accepted, edited, and rejected draft states persist with progress and case summaries.
8. New unknowns from progress inform the next proposal.
9. Stale writes return a conflict; invalid writes leave stored information unchanged.
10. Owner resource administration and active-resource filtering work.
11. Foreign-origin writes are rejected.
12. Deleted cases disappear from lists and authorized case/summary reads.
13. Instruction-like participant text remains case data, without changing the rule engine.
14. Case contents and original consent timestamps persist through server/database restart.

Browser coverage:

- Initial consent gate, complete guided workflow, unknown answer, back navigation, and goal correction.
- Source validation and focus on the affected source field.
- Claim creation, conflict preservation, and reclassification.
- Negative searches and their details remain visible after reopening.
- Proposal creation, acceptance, rejection, and preservation of the case.
- Recording unclear progress and incorporating it into the saved brief.
- Print media shows only the case brief, excluding application controls.
- Persistence across reload and return-code sign-in after locking.
- No document-level horizontal overflow at 390 × 844 phone size.
- No document-level horizontal overflow at 720 × 500 with 200% text enlargement.
- Keyboard Tab moves to an interactive control; visible focus styling is present.
- A simulated HTTP 500 save failure preserves typed text and a subsequent retry saves it.
- Separate owner login, all-case visibility, and creation of an approved resource.

## Explicit verification limits

### Direct help route

Browser checks passed for direct service browsing without case creation, unconfirmed price labels, mandatory consent before a new brief, saving preparation details into the case summary, reuse of an existing case without duplication, changing the support option, and phone-width layout. The full workflow and beginner-triage browser checks also passed. No booking, payment, currency conversion or external delivery is implemented.

### Voice addition

The voice UI test passed, covering separate per-use consent, start/stop controls, review before insertion, transcript editing, appending without overwriting, saved reviewed text, short text fields, microphone-denial errors, consent withdrawal, transcript discard, unsupported-browser fallback, phone dialog width, and continued typing. The original full browser workflow and all 14 server/domain tests passed again after this change. Runtime JavaScript syntax checks passed.

Voice tests simulate browser speech events. No real microphone was accessed and no live transcription service was contacted, so actual recognition accuracy, device permission behavior, and availability in the user's embedded browser remain to be verified by speaking into the app. This limitation is surfaced through capability detection and clear service-error messages.

This is local-preview validation, not internet-hosting or production-security certification. Full screen-reader review and an independent accessibility audit were not performed. Text enlargement was checked at 200%; this is not a claim of testing every operating-system/browser zoom combination. Clipboard behavior includes success/failure handling but was not tested against every OS clipboard permission setting.

Research AI is disabled. Research-AI-provider timeout, invalid-model-output, and provider-consent tests are therefore not applicable; the organiser uses deterministic local rules for proposals. Optional dictation uses the browser's separate speech service after voice-specific consent. No external research-AI adapter has been represented as working.

The questionnaire preserves user-entered context rather than extracting dates, people, or facts automatically from narrative answers. Users can revisit any section; the proposal engine adapts to supplied gaps, conflicts, and progress. Multiple people and events can be described in context fields; this version does not offer a separate linked person/event editor.

Professional-review packets are copied or printed locally and do not send requests to FJ or another professional. No resources are pre-approved or automatically matched. No genuine customer trial or recommendation-quality validation was conducted.

Before real-data use: approve the privacy wording and retention/backup arrangements. Before remote use: implement and verify HTTPS hosting, deployment-specific session/access protections, operational backup/recovery, and private participant access from other devices.

Seven-step guide: browser checks passed for every next-step transition, previous/direct navigation, no case creation while reading, direct access to service options, consent before starting a case, preservation of existing case answers, and phone-width layout. Service-route checks and JavaScript syntax also passed.

Payment rehearsal: four payment backend tests passed for price integrity, ownership/origin checks, duplicate requests, terminal states, connection-failure retries, Stripe response verification and rejection of live keys. Browser checks passed for consent, test acknowledgement, demo success/decline/cancel, persisted order history and phone layout. Existing 14 backend tests and service/triage browser checks passed. Stripe tests use simulated responses: no actual provider checkout, refund, dispute, charge or booking was performed.

## Saveable beginner journey and canonical offers
22 backend/domain/payment tests passed after this update, including journey persistence across server restart, participant isolation, projection into the brief/evidence/search history, duplicate prevention, bounded inputs, preservation of manual edits and clearing only unchanged generated records. JavaScript syntax checks passed. The services and triage browser scripts were updated for the new copy but were NOT rerun. Browser access to the isolated QA page was denied; no alternate browser route was used. The new question navigation, conditional questions, repeated-clue controls, focus handling, phone layout and voice placement require a fresh hands-on browser check. Prior browser passes above describe earlier versions. No real payment, booking, upload or AI session was performed.
