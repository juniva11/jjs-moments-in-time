# Fieldnotes — Family History Next-Step Organiser

A working local application built from the supplied Family History Next-Step Organiser design. It uses Node.js 24 and its built-in SQLite database. There are no application packages to install, research-AI requests, paid services, analytics, or remote genealogy searches. Optional voice dictation uses the browser's speech service, which may process audio externally after specific consent.

## Run

1. Install Node.js 24 or newer if it is not already available.
2. Open a terminal in this folder and run `node server.mjs`, or run `Start.ps1` in PowerShell.
3. Open **http://127.0.0.1:4317** in a browser on the same computer.
4. Choose **Begin a research case**, read the privacy notice, and consent. Save the private return code displayed in the case workspace.

The server listens only on loopback. It is a local evaluation build, not an internet-hosted service. Keep the server running while using it. Stop it with Ctrl+C when launched in a terminal; the PowerShell launcher records a process ID for stopping its background server.

## Participant workflow

Each participant receives a random private return code. The server stores only its hash. A return code unlocks that participant's cases; it is not a public sharing link. Browser sessions last up to 30 days unless explicitly locked. Use **Lock workspace** on a shared computer. Returning with the code works in another browser on this computer while the server is running.

The guided workspace captures a question, people, relationships, variations in names, dates, places, context, evidence, and previous searches. Answers save after a short pause and at navigation boundaries. Evidence and search-entry forms save when their explicit add/save button is pressed. Follow the visible save status before closing the browser. Claims labelled documented must have source details or the explicit missing-source marker.

Review the five evidence categories, then create one transparent rule-based proposal. Accept, edit, or reject it. Rejection preserves the case. The case brief includes previous proposals and progress. Record a found, not found, or unclear outcome before proposing another step. Copy or print the brief; optional professional-help fields are included in the same packet. Preparing a packet does not contact anyone.

## Owner access

The first server launch generates `owner-key.txt` in the private data directory. The default directory is `.private` beside `server.mjs`. Open that file locally, select **Owner access**, and paste the key. Do not share the owner key with participants. Owner access can view/delete all cases, review their packets, and maintain the approved resource list. Participants can browse active resources but cannot edit them. Resources are not automatically matched to cases.

Set `FH_DATA_DIR` before starting to use a different storage location. Set `PORT` to change the default port. Data directories and secrets must stay out of source control and application archives.

## Voice and text input

Use **Use voice** beside a case text field to dictate an answer. The app asks for separate voice-processing consent before starting the microphone. Select the spoken language, choose **Start microphone**, allow browser microphone access, speak, and choose **Stop microphone**. Review and correct the transcript, then select **Add text to answer**. Text is appended to your existing answer, and follows the same saving behavior as typed text. It is not added to the case while you are speaking.

The app does not record, upload, or store audio itself. The browser's speech-recognition service may send audio to its provider; provider privacy/retention terms apply. Voice consent resets for every dictation. The microphone stops on cancellation, consent withdrawal, leaving the page, recognition errors, or after 90 seconds. Transcripts may mishear names, dates, or places: review them before adding.

Speech recognition and microphone permissions depend on the browser and device. Some embedded browsers do not support it, even when a full browser on the same computer does. The app displays a fallback message and leaves typing available when the API is absent, microphone permission is denied, or the service fails. Device keyboard dictation is another option. No transcription API key is required.

Reference: [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition).

## Privacy and storage

- SQLite persists cases, resource records, hashed return codes, and hashed session tokens. The database is not application-encrypted. Protect the computer account, disk, and backup access.
- HTTP is used only on localhost. Cookie sessions are HttpOnly and SameSite=Strict; `Secure` is intentionally absent because this preview has no TLS. Do not expose this server to a network or reverse proxy as-is.
- Owner access is separate from participant access and is enforced by the server on every case endpoint. Same-origin write checks, host checks, body-size limits, input validation, output encoding, optimistic save revisions, and login throttling are included.
- Deletion removes the case from normal access immediately. SQLite secure deletion is enabled, but journal files, disk snapshots, and independent backups may retain historical bytes. This is not a forensic erasure guarantee.
- Sessions expire after 30 days. There is no email recovery. Keep return codes privately; anyone possessing a code can open that participant's cases.
- Use fictional data until the owner approves the privacy wording and confirms the computer's storage and backup arrangements.

## Recommendation behavior

No AI provider is configured or simulated. The rule engine first checks missing question/people/place/date information, then new unknowns from progress, conflicts, missing evidence, missing source descriptions, and missing research logs. It offers one generic organising action tied to the relevant gap. With a fuller case it suggests reviewing an existing source/result, without claiming that a new record exists. It does not parse narrative text into proven facts or silently classify claims.

These transparent, conservative rules are the package's requested fallback. They do not validate genealogical accuracy or replace specialist judgement. The quality of next-step guidance with real users has not been validated.

## Check the build

`node --check server.mjs`

`node --check core.mjs`

`node --check public/app.js`

`node --test tests/app.test.mjs`

For browser checks, make Playwright available in Node's module lookup path and run `node tests/browser.ui.mjs`. The script uses installed Microsoft Edge by default; set `BROWSER_CHANNEL` to another supported Playwright channel if needed. `FH_SCREENSHOT_DIR` optionally saves review images. Browser tests run their own server and temporary database with fictional records and remove them afterward.

Run `node tests/voice.ui.mjs` for voice interaction checks. These use simulated speech events to verify consent, transcript review, insertion, errors, cancellation, and fallback states without accessing a real microphone or contacting a speech service.

The application serves authored assets directly, so no bundler or compilation step is needed. `npm run build` is a syntax check of all runtime JavaScript; `npm test` runs server/domain tests if npm is available.

## Environment adaptation and remaining rollout work

The package's event-platform dashboard, database, and AI allowance were not included. This build substitutes a local Node server, SQLite, private return codes, and a separate owner key. It has not been publicly deployed. Remote participant access needs an HTTPS hosting design, production session/storage hardening, deployment-specific authorization testing, backup/retention decisions, and approved privacy wording before real-family-information trials.

No customer trial, market validation, genealogy search, outbound message, professional booking, or payment was performed. See `VALIDATION.md` for actual verification and limits.

## Planned additions

The home screen previews four planned additions: a fuller guided family builder, family connections, memories, and photographs. These are informational previews only; no release date, linked family-tree editor, dedicated memory album, or photo upload is provided by these cards. The beginner journey can save text answers, memory descriptions and captions.

## Help options and preparation briefs

Visitors can go directly to Help from FJ & prices without completing the DIY guide. Draft prices now show A$100 per hour guided, A$200 per hour research, a free 15–20-minute discovery conversation, and later workshops/handouts. The guided bundle is A$270 for three 60-minute sessions. Earlier draft rates are superseded. No real booking or payment is available. Proposed deposit, extension and rollover terms require settlement before real sales. Selecting an option opens a short preparation form after consent, or reuses the open case. The saved case brief includes the selected support, question, desired outcome, relevant people, previous work and help needed. Saving does not send a message or book a service. Run `node tests/services.ui.mjs` with Playwright available for the service-route checks.


## Choosing a starting point

The research desk offers a beginner DIY guide and a specific-question route. Introductory guidance is available before consent or saving any personal case data. Starter questions can be edited. Every unfinished section has Go straight to my case brief; an empty research goal is explicitly recorded as not yet known. Existing section navigation supports returning to any question. Help me get started is available from a case and preserves saved answers. Privacy and voice notices show essential information first, with expandable explanations; explicit consent remains required.


The help-and-prices page also previews Stripe, PayPal, Square, bank transfer/PayID, and a possible Shopify shop. All are explicitly unavailable; these are informational cards without payment buttons, financial-detail collection, or connected providers. Final payment options remain to be confirmed.

## Seven-step beginner guide
Help me get started offers a public seven-lesson reading guide plus Begin step 1 for a saveable, one-question-at-a-time journey after consent. The canonical steps are self, closest people, focus person/question, home clues, search, story/source notes, and next action. Reading is available without an account. Journey answers and position persist within the case. Back, Continue, Skip, I don’t know, written help, Save and finish later, direct step navigation and Go straight to my case brief are available. Reopen a case and choose Continue beginner journey to resume. Optional voice uses the existing separate consent/review workflow.

## Test payments
The sidebar now includes Try payments (test only). Default mode is a local demonstration with saved test orders and success, decline and cancellation scenarios. An optional Stripe test-only adapter is prepared but has not been connected to an account. See PAYMENTS.md for setup, verification and limits. Other providers and all real payments remain unavailable.

The shared business introduction now includes civil celebrancy with Jeffrey and family-history guidance with FJ. A celebrancy information page is marked as being prepared; it has no invented packages, contact details or booking functionality. The About page and footer include the registered name, ABN 75 393 147 103, and domain jjsmomentsintime.com. JJViews and the book websites remain separate future plans.
