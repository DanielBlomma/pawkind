# Task scripts, accessibility scenarios and consent plan

This file gives the scripts for the usability tests of the clickable prototype
(backlog items P0-04 and P0-05). It has one task script each for the donor, the
shelter and the company sponsor, one accessibility scenario for each row of the
accessibility table, and the consent and data plan for the test persons.

- **Source:** the project plan, section 2 (example journeys), section 3
  (accessibility by design and validation), backlog item P0-02 and milestone
  M0. The personas are in [docs/personas.md](personas.md).
- **Status:** a proposal for the first usability tests. The values in
  [Daniel must confirm](#daniel-must-confirm) are provisional.
- **Who contacts the test persons:** only Daniel. The agents never contact real
  persons (memory #2111).

## 1. How to run a session

1. Daniel recruits 5 to 8 test persons for the early iterations (plan section
   3). Daniel aims for a mix that includes older users, people with visual or
   other accessibility needs, and users in Malaysia. The team does not record
   these categories for each person. The group is small and is not
   statistically representative.
2. Each session has a facilitator and, if possible, an observer. A session is
   approximately 45 minutes.
3. Before the session, the facilitator gets the consent of the test person
   ([section 4](#4-consent-and-data-plan)).
4. The test person uses their own device, their own browser and their own
   assistive technology and settings, if possible.
5. The facilitator reads the **task text** aloud and also gives it on paper or
   on the screen. The facilitator does not show the steps or the names of the
   buttons.
6. The **expected steps** are for the facilitator and the observer only. The
   test person can use a different path. A different path is not a failure.
7. The facilitator helps only when the test person asks or stops for more than
   2 minutes. The observer records each help as "help".
8. After each task, the facilitator asks: "What was easy? What was difficult?
   What did you expect to see?"
9. After the session, the facilitator pushes "Reset demo" on the demo shelter
   dashboard, and resets the demo data with the command
   `pnpm demo:reset` in the root folder of the repository
   ([moderator guide, section 5](usability/moderator-guide.md#5-reset-the-demo-data)). If the test person
   agrees, the facilitator also removes the browser preferences of the
   prototype from the test device ([section 4](#4-consent-and-data-plan)).

**Measure:** the UX target is that at least 80% of the test persons complete
each core task without help. The report gives the sample size and each
barrier. The team corrects each accessibility blocker, also when the
completion rate is high (plan section 3).

**Demo data:** each demo campaign, photo and story shows "Demo". Each payment,
confirmation and receipt shows "Simulated". No test person enters real card
data, also not for a test (memories #2107, #2127 and #2133).

## 2. Task scripts

### TS-1 Donor: a simulated one-time donation

Source: example journey 1 and the donor P0 journey in
[docs/personas.md](personas.md#3-donor).

**Start state**

- The prototype is open on the home page [screen 1], in the language that the
  test person selects (English or Bahasa Melayu).
- The test person has no account and is not logged in.
- The demo data has at least one campaign for a cat with a medical need. The
  campaign shows a funding target in RM, a care purpose, a source of
  verification and the current progress.

**Task text (read aloud)**

> You want to help a cat that needs medical care. Find a campaign for a cat,
> and give RM 20. This is a test: no real money moves.

**Expected steps (observer only)**

1. Browse or search for a cat with a medical need [screen 1].
2. Open the campaign page and find the funding target, the care purpose, the
   source of verification and the progress [screen 2].
3. Select or type RM 20 [screen 3].
4. Review the amount and the recipient. Find the statement that the payment
   is simulated [screen 3].
5. Confirm the simulated payment [screen 3].
6. See the receipt marked "Simulated" [screen 4].

**Success condition**

- The test person gets a receipt marked "Simulated" for RM 20 to the selected
  campaign, without help.
- After the task, the test person can say what the money is for, and that the
  payment was simulated.

**The observer records:** the time to the receipt, each help, each error and
how the test person corrected it, and if the test person saw the source of
verification.

### TS-2 Shelter: create, publish and update a campaign

Source: example journey 2 and the shelter P0 journey in
[docs/personas.md](personas.md#4-shelter-or-rescuer).

**Start state**

- The test person is logged in to a demo shelter profile [screen 5].
- The facilitator gives the test person a demo photo file (marked "Demo") and a
  fact card. The test person does not use their own photos or real personal
  data.
- The fact card has: the name of the animal, the species, the need (for
  example a leg operation), the funding target (RM 1,500) and the evidence
  (a demo vet estimate).
- The demo data has the draft function ready. The draft contains only the
  facts from the fact card (memory #2132).

**Task text (read aloud)**

> You work at an animal shelter. Make a campaign for the animal on this card,
> with this photo. Make sure that the text is correct before the campaign is
> public, and add one sentence of your own that thanks the donors. Then tell
> the donors that the animal had a check-up.

**Expected steps (observer only)**

1. Start a new campaign [screen 5].
2. Upload the demo photo, enter the facts from the fact card and the funding
   target, and add the evidence [screen 5].
3. Read the draft and the photo recommendations [screen 6].
4. Compare the draft with the fact card. Add one sentence that thanks the
   donors. Do not change the facts [screen 6].
5. Send the campaign to the moderator [screen 6]. The dashboard shows it with
   "Status: Waiting for review".
6. Write a progress update and send it to the moderator [screen 7]. The
   dashboard shows it with "Status: Waiting for review".

**Success condition**

- The campaign waits for review. Its preview shows the funding target
  RM 1,500, only the facts from the fact card (memory #2132) and the sentence
  of the test person.
- The progress update waits for review. The campaign and the update are
  published only after the demo moderator approves them (#3517).
- The test person completes the task without help.

**The observer records:** if the test person compared the draft with the
fact card, if the test person could edit the draft, if the test person
understood that nothing is public before the moderator approves it, and
how the test person used the photo recommendations.

### TS-3 Company sponsor: a simulated sponsorship and its impact

Source: example journey 3 and the sponsor P0 journey in
[docs/personas.md](personas.md#5-company-sponsor).

**Start state**

- The test person is logged in to a demo company profile and is on the sponsor
  opportunities page [screen 8].
- The demo data has campaigns in at least two categories, for example medical
  care and food.
- The impact view has no verified data. All its impact values show
  "Illustrative".

**Task text (read aloud)**

> Your company wants to give RM 500 to help animals that need medical care.
> Select where the money goes. Then find out what your company can tell its
> staff about the result.

**Expected steps (observer only)**

1. Select the category medical care [screen 8].
2. Read why the campaigns show, and choose one campaign or a portfolio
   [screen 8].
3. Enter RM 500, review the allocation and confirm. See that the confirmation
   is marked "Simulated" [screen 8].
4. Open the impact view and read the allocation and the progress [screen 8].

**Success condition**

- The test person gets a confirmation marked "Simulated" for RM 500, without
  help.
- In the impact view, the test person can say which campaigns get the money,
  and that the impact values are illustrative and not verified.

**The observer records:** if the test person understood the allocation, and
if the test person thought that an illustrative value was a real result.

## 3. Accessibility scenarios

Each scenario repeats a task script with a different setup. Each row of the
accessibility table in plan section 3 has one scenario. The test person
selects the setup. The facilitator never asks about a disability or the age,
and the app never selects a setup from age, disability or nationality
(memory #2128).
A test person can do more than one scenario.

The automated checks (axe-core and keyboard tests in CI, memory #2126) do not
replace these scenarios.

| ID | Row of the plan table | Script | Setup |
|---|---|---|---|
| A-1 | Low vision and color vision | TS-1 | High contrast setting, then a color vision simulation (grayscale) |
| A-2 | Text scaling and reflow | TS-1 | 200% browser zoom on desktop, then a 320 CSS px wide viewport, then a text spacing override |
| A-3 | Blind users | TS-1 | A screen reader: VoiceOver on iOS and NVDA on Windows, or an equivalent combination |
| A-4 | Motor needs | TS-2 | Keyboard only on desktop, then touch only on a mobile phone |
| A-5 | Cognitive needs / older users | TS-1 | The optional simplified view |
| A-6 | Younger users | TS-1 | A mobile phone, default settings |
| A-7 | Hearing needs | TS-2 | Sound off, no microphone |
| A-8 | Sensory needs | TS-3 | The reduced motion setting of the operating system |
| A-9 | Language and script | TS-2 | Bahasa Melayu, then a screen reader in Bahasa Melayu |

### A-1 Low vision and color vision

**Steps:** do TS-1 with the high contrast setting. Then look at the campaign
list, the campaign page and the amount form in grayscale. Type an amount that
is not valid, for example RM 0, to show the error state.

**Success condition:** the test person can read all text and controls, the
focus and the error in each theme. Each status (for example "verified" and the
progress) shows with text or an icon with a label, not by color alone. The
contrast check of the team agrees: 4.5:1 for normal text, 3:1 for large text
and for controls.

### A-2 Text scaling and reflow

**Steps:** do TS-1 at 200% zoom. Then do steps 2 to 4 of TS-1 at 320 CSS px
width. Then apply a text spacing override (line height 1.5, letter spacing
0.12 em, word spacing 0.16 em, paragraph spacing 2 em).

**Success condition:** no content or function is lost or covered. The page
scrolls in one direction only. The lines of text are not too long to read.

### A-3 Blind users

**Steps:** do TS-1 with a screen reader, with gestures on the mobile phone or
with the keyboard on desktop. Before the confirmation, enter RM 0. Check the
error announcement. Correct the amount to RM 20. Complete TS-1.

**Success condition:** the test person finds the campaign with the headings
and landmarks. The photo of the animal has a meaningful description that the
shelter approved, and decorative images are silent. The screen reader reads
each control with a clear name, announces the error for a wrong amount, and
announces the simulated confirmation. The test person gets the receipt without
help.

### A-4 Motor needs

**Steps:** do TS-2 with the keyboard only. Then do steps 1 to 5 of TS-2 on a
mobile phone with touch only. Log in to the demo shelter profile at the start.

**Success condition:** the focus is always visible and the keyboard never
gets trapped. Each function works without a drag or a complex gesture (for
example the photo upload). The primary touch controls are 44×44 CSS px or
more (memory #2125). The login allows paste and a password manager, and has
no puzzle or memory test.

### A-5 Cognitive needs / older users

**Steps:** switch on the simplified view in the accessibility settings
[screen 9]. Do TS-1. Enter a wrong amount one time, then correct it.

**Success condition:** the text is plain and the navigation is the same as in
the default view. Each icon has a text label. The app asks for an explicit
confirmation before the simulated payment. The error says what is wrong and
how to correct it, and the test person can correct it without help. The
simplified view has the same functions as the default view.

### A-6 Younger users

**Steps:** do TS-1 on a mobile phone. The test person is an adult (see
[section 4](#4-consent-and-data-plan)) who reads the app as a young user.

**Success condition:** the app explains each step clearly. The app does not
ask for the age or other data that the donation does not need. The app has no
urgency text that pushes the user to give money, and no preselected amount or
recurring payment. The app asks for an explicit confirmation before the
simulated payment.

### A-7 Hearing needs

**Steps:** do TS-2 with the sound off and without a microphone. Open a
campaign that has a video, if the demo data has one.

**Success condition:** the test person completes TS-2 with typed text only. No
information is available only as sound. Each video has captions. Voice entry
is not available in P0 (it is a P1 item), so no step needs it.

### A-8 Sensory needs

**Steps:** switch on reduced motion in the operating system. Do TS-3.

**Success condition:** the app respects the setting: no animation starts by
itself (for example the progress bars do not move). No content flashes. No
video or sound plays automatically.

### A-9 Language and script

**Steps:** select Bahasa Melayu. Do TS-2. Type a wrong funding target to show
an error. Then do step 1 to step 3 of TS-2 with a screen reader in Bahasa
Melayu.

**Success condition:** all labels, help texts and errors are in Bahasa Melayu.
The screen reader reads the text with the Malay voice, because the page
language is correct. Long translations do not break the layout at 320 CSS px.
The font shows all characters. Note: right-to-left scripts are a future need
and are not tested in P0.

## 4. Consent and data plan

This plan applies to each test person. Daniel finds and contacts the test
persons, gets the consent and keeps the personal data (memory #2111). The
agents get only the anonymous findings.

### Before the session

Daniel tells each test person, in writing and in English or Bahasa Melayu:

1. The purpose: a test of a prototype of a fundraising app for animal shelters.
   The test examines the app, not the person.
2. All payments are simulated. No real money moves. Never enter real card
   data.
3. The session is voluntary. The test person can stop at any time, without a
   reason. After the session, the test person can ask Daniel to delete their
   data.
4. Which data the team keeps, where, and for how long (the table below).
5. The contact for questions and for deletion: Daniel.

### Consent

The test person gives a separate consent for each item. Only the first two items
are necessary to take part.

| Item | Necessary |
|---|---|
| I am 18 years or older. | Yes |
| I take part in the test session. | Yes |
| The team records the screen during the session. | No |
| The team records my voice during the session. | No |
| The team can use my words as an anonymous quote in the findings. | No |

The consent records only "18 years or older: yes", not the age. The team
does not record a face on video.

### The data, the storage location and the retention time

| Data | Why | Storage location | Who can access | Retention time |
|---|---|---|---|---|
| Name and contact details | To arrange the session and to answer a deletion request | Daniel's private research folder: an encrypted storage, never the repo, the demo app or a Kaggle notebook | Daniel | Deleted on 31 May 2027 |
| Signed consent form | Proof of the consent | Daniel's private research folder | Daniel | Deleted on 31 May 2027 |
| The key from the name to the code (P1 to P8) | To delete the data of one person on request | Daniel's private research folder | Daniel | Deleted on 31 May 2027 |
| Screen and voice recordings (only with consent) | To examine a barrier again | Daniel's private research folder. A remote session records locally, not in the cloud of the video call service. | Daniel | Deleted 30 days after the session |
| Session notes with the code (P1 to P8), not the name | To find and rank the barriers | Daniel's private research folder | Daniel, and the team for the analysis | Deleted on 31 May 2027 |
| The setup: device, browser, assistive technology, settings and language | To repeat a barrier | In the session notes | Daniel, and the team for the analysis | Deleted with the session notes |
| Data typed into the prototype | Necessary for the tasks | The browser on the test device, in the `pawkind-*` keys of the rows below. A simulated donation and a simulated sponsorship also add one record to the demo database (rows below). | The test person, on the test device | The rows below give the retention time of each key. A record of a simulated donation or a simulated sponsorship stays in the demo database until the facilitator resets the demo data after the session ([moderator guide, section 5](usability/moderator-guide.md#5-reset-the-demo-data)). |
| Browser preferences of the prototype: theme, larger text, simplified view and reduced motion | The prototype applies the choices of the test person | The localStorage of the browser on the test device, keys `pawkind-theme`, `pawkind-text-size`, `pawkind-view` and `pawkind-motion` (`pawkind-*`). The prototype does not send them to a server. | The test person, on the test device | The demo data reset does not remove them. At the end of the session, the facilitator removes the `pawkind-*` keys with the [removal steps](#remove-the-browser-preferences), if the test person agrees. If the test person does not want the removal, or the removal is not possible, the keys stay on the device until the test person removes them or clears the browser data. |
| The language of the prototype (`en` or `ms`) | The prototype shows the language that the test person selected | The URL (`/en` or `/ms`) and the `NEXT_LOCALE` session cookie of the browser on the test device. The browser sends both to the prototype server with each request. | The test person on the test device, and the prototype server when it gets a request | The prototype server does not store the language. The browser removes the `NEXT_LOCALE` session cookie when it closes. |
| The animals that the test person follows in the prototype: only the animal ids, for example `milo` | The receipt shows if the test person follows the animal, also after a reload | The localStorage of the browser on the test device, key `pawkind-follows`. The prototype does not send it to a server. No name, no contact details. | The test person, on the test device | The demo data reset does not remove it. At the end of the session, the facilitator removes it with the other `pawkind-*` keys with the [removal steps](#remove-the-browser-preferences), if the test person agrees. Else it stays until the test person removes it or clears the browser data. |
| Simulated sponsorships of the prototype: the reference, the amount, the selected campaigns with the part of each, and the date | The prototype shows the confirmation and the sponsor dashboard after a simulated sponsorship, also after a reload | The sessionStorage of the browser tab on the test device, key `pawkind-sponsorships`. The confirmation URL has the reference, and the review URL has the selected campaigns, the amount and a random key, so the browser sends them to the prototype server with the request. Confirm records the amount, the campaign ids, the date and the key in the demo database (table `sponsor_preferences`). No company name, no contact details and no card data. | The test person, on the test device, and the prototype server when it gets a request | The browser removes the `pawkind-sponsorships` key when the tab closes. The record stays in the demo database until the facilitator resets the demo data after the session ([moderator guide, section 5](usability/moderator-guide.md#5-reset-the-demo-data)). It has no personal data and no link to the test person. |
| Simulated donation receipts of the prototype: the receipt reference, the campaign, the amount and the date | The prototype shows the receipt after a simulated donation, also after a reload | The sessionStorage of the browser tab on the test device, key `pawkind-receipts`. The receipt URL has the receipt reference, so the browser sends the reference to the prototype server with the request. Confirm records the campaign, the amount, the date and a random key in the demo database (table `donation_simulations`), and the raised amount of the campaign increases. No name, no contact details and no card data. | The test person, on the test device, and the prototype server. Each user of the prototype sees the amount in the raised amount of the campaign, and for a campaign of the demo shelter also in its donation list. | The browser removes the `pawkind-receipts` key when the tab closes. The record stays in the demo database until the facilitator resets the demo data after the session ([moderator guide, section 5](usability/moderator-guide.md#5-reset-the-demo-data)). It has no personal data and no link to the test person. |
| Demo campaigns and demo updates of the demo shelter: the animal name, type, age, care need, funding target, the name of the evidence file, a small copy of the photo, the campaign text, the update text with its campaign, date and optional small photo, the status (Draft, Waiting for review, Published or Rejected) and the reason of the demo moderator for a rejected item | The demo shelter dashboard, the demo moderator and the campaign page show the same demo data in each tab of the browser, also after a reload | The localStorage of the browser on the test device, key `pawkind-demo`. The evidence file itself stays in the page memory until the save, and only its name is kept. The prototype never sends the demo data to a server. To suggest cat or dog, the new campaign form sends a small JPEG copy of the photo to the prototype server each time it asks for a suggestion; the server does not keep the photo. No name or contact details of a person. | The test person, on the test device | The prototype server does not store them. The data stays in the browser after the tab closes. After the session, the facilitator pushes "Reset demo" on the demo shelter dashboard, which removes the `pawkind-demo` key. The [removal steps](#remove-the-browser-preferences) also remove it. |
| The text that the test person types in a draft, before the automatic save keeps it | A reload just after a key, or after a failed save, keeps the text (B-180) | The sessionStorage of the browser tab on the test device, keys `pawkind-draft-copy-{id}`. The keys also have the language of the text. After the test person changes the text in step 3 of a new campaign, they also have the number of text changes, so that a reload finds the newest text. A saved demo draft has no copy. | The test person, on the test device | The browser removes the keys when the tab closes. |
| The last new demo campaign that the browser could not save, for example because its storage is full: a random campaign id, the animal name, type, age, care need, funding target, the name and the type of the evidence file, a small copy of the photo, the SHA-256 hash of the photo file if the browser can calculate it, the campaign text, the number of text changes after the test person changes the text in step 3, and the language (`en` or `ms`) of the facts and of the text | A reload opens step 3 again with the same photo, facts and text (B-196) | The sessionStorage of the browser tab on the test device, key `pawkind-demo-unsaved`. The browser keeps the number of text changes to find the newest text after a reload. The prototype does not send it to a server. | The test person, on the test device | The prototype removes the key after a successful save of the campaign. "Reset demo" removes the key and the copy of its text in the tab where the facilitator pushes it. Else the browser removes the key when the tab closes. |
| The anonymous session id of the browser tab: a random uuid | The API groups the events of one tab for the bot model ([event-log.md](event-log.md)) | The sessionStorage of the browser tab on the test device, key `pawkind-visit`. The browser sends it to the prototype server with each donation, click and share event. It has no link to the test person, an account or the device. | The test person, on the test device, and the prototype server | The browser removes the `pawkind-visit` key when the tab closes. |
| The anonymous event log: the session id, the type (donation, click or share), the time, the campaign, the amount of a donation, the class of the user agent (browser, automation or unknown) and a salted hash of the IP address | The bot model flags a session for the moderator ([event-log.md](event-log.md)) | The demo database (table `visit_events`). No clear IP address, no full user agent, no name and no contact details. | The team | An automatic daily run of the purge deletes the event after it is 30 days old. This is normally not later than 31 days after the event. If a daily run is late or fails, the event can stay longer. The next run that works deletes each event that is then more than 30 days old. Each deploy also runs the purge, after the migration and the demo data. A person can also run it by hand (`uv run python -m app.events.purge` in `services/api`). |
| Anonymous findings: barriers, completion rates, sample size, quotes with consent | To correct the design and to report the result | `docs/` in the public repo | Everybody | Kept |

### Remove the browser preferences

Remove only the `pawkind-*` keys. Do not clear the other browser data of the
test person.

- **Desktop browser:** open the prototype, open the console of the developer
  tools, and run this command:

  ```js
  Object.keys(localStorage).filter((k) => k.startsWith("pawkind-")).forEach((k) => localStorage.removeItem(k));
  ```

- **Mobile browser:** connect the phone to a computer, open the remote
  developer tools for the prototype page, and run the same command in the
  console. If the remote developer tools are not available, do not remove the
  site data. Leave the preferences on the device, and tell the test person.

**Data that the team never collects:** age, disability, health, nationality or
ethnic origin, real card or bank data, and photos of the test person. The
setup (for example "NVDA" or "200% zoom") describes the tools, not the
person (memory #2128).

## Daniel must confirm

Each item is a proposal of the team. Daniel confirms it or changes it, and
then changes this file.

1. **Storage service.** Which encrypted service is Daniel's private research
   folder (section 4)?
2. **Retention dates.** Is 31 May 2027 correct? It is one month after the
   anticipated winners announcement on 30 April 2027
   ([docs/competition.md](competition.md), section 1). Are 30 days correct for
   the recordings?
3. **Legal review.** Does the plan agree with the GDPR, and with the Malaysian
   Personal Data Protection Act 2010 for test persons in Malaysia? The plan
   says that participant consent needs appropriate review (plan,
   planning assumptions).
4. **Adults only.** Are all test persons 18 years or older? Scenario A-6 then
   uses an adult test person.
5. **Video in P0.** Does a P0 campaign have video? If not, scenario A-7 checks
   only that no information is available only as sound.
