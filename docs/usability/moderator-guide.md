# Moderator guide for the usability sessions

This guide tells the facilitator and the observer how to run one usability
session of the clickable prototype with one test person. It has the session
steps, the three task scripts, the nine accessibility scenarios and the reset
of the demo data.

- **Source:** [docs/task-scripts.md](../task-scripts.md), section 1 (how to run
  a session), section 2 (task scripts TS-1 to TS-3), section 3 (accessibility
  scenarios A-1 to A-9) and section 4 (consent and data plan).
- **Changes from the source:** the guide follows the prototype as it is built
  now (memory #2447). The shelter task and the sponsor task start without
  login, because the prototype has no login. Where the source says "logged
  in", this guide gives the start state without login.
- **Status:** a proposal for the first usability round. The open items of
  [Daniel must confirm](../task-scripts.md#daniel-must-confirm) also apply to
  this guide.
- **Who contacts the test persons:** only Daniel. The agents never contact real
  persons (memory #2111).
- **The other documents of the kit:** the consent form in
  [English](consent-form-en.md) and in [Bahasa Melayu](consent-form-ms.md),
  and the [results template](results-template.md).

## 1. Prepare the round

Do these steps one time before the first session:

1. Find 5 to 8 test persons (Daniel only). Aim for a mix that includes older
   users, people with visual or other accessibility needs, and users in
   Malaysia. Do not record these categories for a person (memory #2128).
2. Give each test person a code from P1 to P8. Keep the key from the name to
   the code only in Daniel's private research folder. Use only the code in the
   notes.
3. Start the prototype and write down its address. The README tells how to
   start it. Open each page of the three tasks one time, in English and in
   Bahasa Melayu, to make sure that it works.
4. Prepare two demo files for TS-2:
   - **The demo photo:** a photo of an animal that Daniel has the right to use.
     It must not show a person. Give it a file name that starts with `demo-`.
   - **The demo evidence:** a demo vet estimate as an image or a PDF. Write
     "Demo" on it. It must not contain real personal data.
5. Print or prepare on the screen the [fact cards](#fact-cards-for-ts-2) and
   the task texts.
6. Prepare one consent form for each person, and one copy of the
   [results template](results-template.md) for the round.
7. Do one practice session with a colleague, if possible. Correct this guide if
   a task text is not clear.

### Fact cards for TS-2

Give the test person these two cards on paper or on the screen.

**Card 1: the new campaign**

| Fact | Value |
|---|---|
| Name of the animal | Kiki |
| Type of animal | Cat |
| Age | 3 years |
| Care need | Surgery on a broken leg |
| Funding target | RM 1,500 |
| Evidence | The demo vet estimate file |
| Photo | The demo photo file |

**Card 2: the progress update**

| Fact | Value |
|---|---|
| Campaign | Vaccines for Milo (a published demo campaign of the shelter) |
| News for the donors | Milo had a check-up. The vet says that he is healthy. |

## 2. Run a session

A session is approximately 45 minutes. It has a facilitator and, if possible,
an observer.

### Before the test person starts

1. Get the consent of the test person with the consent form in
   [English](consent-form-en.md) or in [Bahasa Melayu](consent-form-ms.md).
   Do not start the session without the two necessary items.
2. Start the screen and voice recordings only for the items that the test
   person accepted. Do not record a face.
3. The test person uses their own device, their own browser and their own
   assistive technology and settings, if possible.
4. Open the prototype on the home page in a new browser tab. Make sure that the
   tab has no data from an earlier session ([section 5](#5-reset-the-demo-data)).
5. The test person selects the language (English or Bahasa Melayu).

### Introduction script (read aloud)

> Thank you for your help. Today we test a prototype of an app that helps
> animal shelters to get money. We test the app, not you. You cannot make a
> mistake. All payments are simulated: no real money moves. Never type real
> card data. Please say aloud what you think and what you look for. I cannot
> help much during a task, because we want to see where the app is not clear.
> You can stop at any time, without a reason. Do you have a question before we
> start?

### During each task

1. Read the **task text** aloud. Also give it on paper or on the screen. Do not
   show the steps or the names of the buttons.
2. The **expected steps** are for the facilitator and the observer only. The
   test person can use a different path. A different path is not a failure.
3. Help only when the test person asks, or stops for more than 2 minutes. The
   observer records each help as "help".
4. Do not answer a question about the app with the answer. Ask back, for
   example: "What do you think?" or "Where would you look?"
5. After the task, ask: "What was easy? What was difficult? What did you expect
   to see?"
6. The observer writes the result in the [results template](results-template.md)
   with the code of the person, never the name.

### After the session

1. Ask: "Is there something more that you want to tell us about the app?"
2. Thank the test person.
3. Reset the demo data ([section 5](#5-reset-the-demo-data)).
4. Stop the recordings. Keep them only in Daniel's private research folder.

**Measure:** the UX target is that at least 80% of the test persons complete
each core task without help. The report gives the sample size and each
barrier. The team corrects each accessibility blocker, also when the
completion rate is high.

**Demo data:** each demo campaign, photo and story shows "Demo". Each payment,
confirmation and receipt shows "Simulated". No test person enters real card
data, also not for a test (memories #2107, #2127 and #2133).

## 3. Task scripts

### TS-1 Donor: a simulated one-time donation

**Start state**

- The prototype is open on the home page (Discover) [screen 1], in the
  language that the test person selected.
- The test person has no account. The prototype has no login.
- The demo data has cat campaigns with a medical need, for example "Vaccines
  for Milo" and "Eye treatment for Rimau".

**Task text (read aloud)**

> You want to help a cat that needs medical care. Find a campaign for a cat,
> and give RM 20. This is a test: no real money moves.

**Expected steps (observer only)**

1. Search, or filter by animal and type of help, for a cat with a medical need
   [screen 1].
2. Open the campaign page and find the funding target, the care purpose, the
   source of verification and the progress [screen 2].
3. Push the donate button. Select RM 20, or select "Another amount" and type
   20 [screen 3].
4. On the check page, review the amount, the campaign and the shelter. Find the
   text that the payment is simulated [screen 3].
5. Confirm the simulated donation [screen 3].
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

**Start state**

- The prototype is open on the home page. The test person is not logged in and
  does not need an account: "For shelters", then "Try the demo shelter", opens
  the dashboard of the demo shelter Paws Haven KL (memory #2302, #2595).
- The facilitator gives the test person the demo photo file, the demo evidence
  file and the two [fact cards](#fact-cards-for-ts-2). The files are on the
  test device. The test person does not use their own photos or real personal
  data.
- The prototype makes a draft text only from the facts that the test person
  enters (memory #2132).

**Task text (read aloud)**

> You work at an animal shelter. Make a campaign for the animal on card 1,
> with this photo. Make sure that the text is correct before the campaign is
> public, and add one sentence of your own that thanks the donors. Then use
> card 2 to tell the donors of Milo that he had a check-up.

**Expected steps (observer only)**

1. Open "For shelters", then "Try the demo shelter", and start a new campaign
   [screen 5].
2. Step 1 of 3: add the demo photo and read the photo tips [screen 5].
3. Step 2 of 3: enter the facts from card 1, the funding target and the
   evidence file [screen 5].
4. Step 3 of 3: compare the text with the facts. Add one sentence that thanks
   the donors. Do not change the facts. The preview shows the sentence while
   the test person types [screen 6].
5. Push "Send to the moderator". The dashboard shows the campaign with
   "Status: Waiting for review" [screen 6]. A test person can also push "Save
   as draft" and continue later with "Edit draft".
6. Go back to the dashboard. Push "Write update" for "Vaccines for Milo". Write
   the news from card 2, look at the preview and push "Send to the moderator".
   The dashboard shows the update with "Status: Waiting for review" [screen 7].

**Success condition**

- The new campaign has the status "Waiting for review". Its preview shows the
  funding target RM 1,500, only the facts from card 1 (memory #2132) and the
  sentence of the test person.
- The update for Milo has the status "Waiting for review" on the dashboard.
- The test person completes the task without help.

**Note:** the demo moderator decides on the sent campaign and the sent update
in the same browser (memory #3517). A new campaign has no update link, so the
update goes to a demo campaign that is already published. Tell the test person
this only if they ask.

**The observer records:** if the test person compared the draft with the fact
card, if the test person could edit the draft, if the test person understood
that nothing is public before the approval, and how the test person used the
photo tips.

### TS-3 Company sponsor: a simulated sponsorship and its impact

**Start state**

- The prototype is open on the home page. The test person is not logged in.
  The prototype has no login and asks for no company name (memory #2329).
- The demo data has campaigns in more than two types of help, for example
  medical care and food.
- The sponsor dashboard has no verified data. It shows "Illustrative – not
  verified impact".

**Task text (read aloud)**

> Your company wants to give RM 500 to help animals that need medical care.
> Select where the money goes. Then find out what your company can tell its
> staff about the result.

**Expected steps (observer only)**

1. Open "For sponsors" [screen 8].
2. Select the type of help "Medical care" [screen 8].
3. Read why each campaign shows. Select one campaign, or more campaigns as a
   portfolio [screen 8].
4. Enter 500. On the check page, review the part of each campaign, and confirm.
   See that the confirmation is marked "Simulated" [screen 8].
5. Open the sponsor dashboard and read the amount per campaign and the progress
   [screen 8].

**Success condition**

- The test person gets a confirmation marked "Simulated" for RM 500, without
  help.
- On the sponsor dashboard, the test person can say which campaigns get the
  money, and that the values are illustrative and not verified impact.

**The observer records:** if the test person understood that the web app splits
the amount as evenly as possible, in whole sen, over the selected campaigns. For
example, RM 500 for three campaigns gives RM 166.67, RM 166.67 and RM 166.66.
Also record if the test person thought that an illustrative value was a real
result.

## 4. Accessibility scenarios

Each scenario repeats a task script with a different setup. The test person
selects the setup. The facilitator never asks about a disability or the age,
and the app never selects a setup from age, disability or nationality
(memory #2128). A test person can do more than one scenario. Write the setup
(the tools and the settings, not the person) in the results template.

| ID | Need | Script | Setup |
|---|---|---|---|
| A-1 | Low vision and color vision | TS-1 | High contrast setting, then a color vision simulation (grayscale) |
| A-2 | Text scaling and reflow | TS-1 | 200% browser zoom on desktop, then a 320 CSS px wide viewport, then a text spacing override |
| A-3 | Blind users | TS-1 | A screen reader: VoiceOver on iOS and NVDA on Windows, or an equivalent combination |
| A-4 | Motor needs | TS-2 | Keyboard only on desktop, then touch only on a mobile phone |
| A-5 | Cognitive needs / older users | TS-1 | The simplified view |
| A-6 | Younger users | TS-1 | A mobile phone, default settings |
| A-7 | Hearing needs | TS-2 | Sound off, no microphone |
| A-8 | Sensory needs | TS-3 | The reduced motion setting of the operating system |
| A-9 | Language and script | TS-2 | Bahasa Melayu, then a screen reader in Bahasa Melayu |

### A-1 Low vision and color vision

**Steps:** do TS-1 with the high contrast setting. Then look at the campaign
list, the campaign page and the amount form in grayscale. Type an amount that
is not valid, for example RM 0, to show the error.

**Success condition:** the test person can read all text and controls, the
focus and the error in each theme. Each status (for example the progress)
shows with text, not by color alone.

### A-2 Text scaling and reflow

**Steps:** do TS-1 at 200% zoom. Then do steps 2 to 4 of TS-1 at 320 CSS px
width. Then apply a text spacing override (line height 1.5, letter spacing
0.12 em, word spacing 0.16 em, paragraph spacing 2 em).

**Success condition:** no content or function is lost or covered. The page
scrolls in one direction only. The lines of text are not too long to read.

### A-3 Blind users

**Steps:** do TS-1 with a screen reader, with gestures on the mobile phone or
with the keyboard on desktop. Before the check page, enter RM 0. Listen for the
error. Correct the amount to RM 20. Complete TS-1.

**Success condition:** the test person finds the campaign with the headings
and landmarks. The demo image has a meaningful description, and decorative
images are silent. The screen reader reads each control with a clear name,
reads the error for a wrong amount, and reads the simulated receipt. The test
person gets the receipt without help.

### A-4 Motor needs

**Steps:** do TS-2 with the keyboard only. Then do steps 1 to 6 of TS-2 on a
mobile phone with touch only. The prototype has no login, thus there is no
login step.

**Success condition:** the focus is always visible and the keyboard never
gets trapped. Each function works without a drag or a complex gesture (for
example the photo upload). The primary touch controls are 44×44 CSS px or
more (memory #2125).

### A-5 Cognitive needs / older users

**Steps:** open Settings and switch on the simplified view [screen 9]. Do
TS-1. Enter a wrong amount one time, then correct it.

**Success condition:** the text is plain and the navigation is the same as in
the default view. Each icon has a text label. The app asks for an explicit
confirmation before the simulated payment. The error says what is wrong and
how to correct it, and the test person can correct it without help. The
simplified view has the same functions as the default view.

### A-6 Younger users

**Steps:** do TS-1 on a mobile phone. The test person is an adult (18 years or
older) who reads the app as a young user.

**Success condition:** the app explains each step clearly. The app does not
ask for the age or other data that the donation does not need. The app has no
urgency text that pushes the user to give money, and no preselected amount or
recurring payment. The app asks for an explicit confirmation before the
simulated payment.

### A-7 Hearing needs

**Steps:** do TS-2 with the sound off and without a microphone.

**Success condition:** the test person completes TS-2 with typed text only. No
information is available only as sound. The P0 demo campaigns have no video,
and voice entry is a P1 item, so no step needs sound or voice.

### A-8 Sensory needs

**Steps:** switch on reduced motion in the operating system. Do TS-3.

**Success condition:** the app respects the setting: no animation starts by
itself (for example the progress bars do not move). No content flashes. No
video or sound plays automatically.

### A-9 Language and script

**Steps:** select Bahasa Melayu. Do TS-2. Type a wrong funding target, for
example 10, to show an error. Then do steps 1 to 3 of TS-2 with a screen reader
in Bahasa Melayu.

**Success condition:** all labels, help texts and errors are in Bahasa Melayu.
The screen reader reads the text with the Malay voice, because the page
language is correct. Long translations do not break the layout at 320 CSS px.
The font shows all characters. Right-to-left scripts are a future need and are
not tested in P0.

## 5. Reset the demo data

The prototype keeps most changes of a test person in the browser. Two actions
also add a record to the demo database of the prototype server:

- A simulated donation (Confirm on the review page of a donation) adds one
  record: the campaign, the amount, the date and a random key. The raised
  amount of the campaign on Discover increases.
- A simulated sponsorship (Confirm on the review page of a sponsorship) adds
  one record: the amount, the selected campaigns, the date and a random key.

These records have no personal data: no name, no contact details, no company
name and no card data. They have no link to the test person. The other demo
data in the database does not change.

After each session, do this step on the computer of the prototype server:

1. Delete the records of the session. In the root folder of the repository,
   run this command:

   ```sh
   pnpm demo:reset
   ```

   The command loads the settings in `.env`. It deletes all simulated
   donations and simulated sponsorships of the prototype. It keeps the fixed
   demo data, also the demo donations. The raised amount of each campaign is
   then the same as before the first session. The command prints the number of
   deleted records. You do not restart the prototype.

Then do these steps on the test device:

1. Open the demo shelter dashboard and push "Reset demo". This removes the demo
   campaigns and the demo updates of the browser (the localStorage key
   `pawkind-demo`). They do not go away when the tab closes.
2. Close each browser tab of the prototype. This removes the simulated
   receipts, the sponsorships, the texts of drafts, a demo campaign that the
   browser could not save, and the anonymous session id (the sessionStorage
   keys `pawkind-receipts`, `pawkind-sponsorships`,
   `pawkind-draft-copy-{id}`, `pawkind-demo-unsaved` and `pawkind-visit`). An
   automatic daily run deletes the anonymous events of the session after they
   are 30 days old. This is normally not later than 31 days after the event. If
   a daily run fails, the next run that works deletes each event that is then
   more than 30 days old ([event-log.md](../event-log.md)).
3. Ask the test person if you can remove the preferences and the follows of the
   prototype from the device. If the test person agrees, remove the
   `pawkind-*` keys with the
   [removal steps](../task-scripts.md#remove-the-browser-preferences). Do not
   clear the other browser data of the test person.
4. Close the browser. This removes the language cookie `NEXT_LOCALE`.
5. Before the next session, open the prototype in a new tab. The dashboard of
   the shelter must show no new campaign, and the sponsor dashboard must show
   no sponsorship. On Discover, the raised amount of each campaign must be the
   same as before the first session.

On a device of the team, you can also use a private browser window for each
session. Close the private window after the session to remove all its browser
data.

## 6. The automated tests

The automated browser tests do the donor, shelter and sponsor journeys at
320 CSS px and at desktop width, with the keyboard only and with touch only.
Other tests make sure that each prototype page has a way to another page, and
that axe-core finds no critical or serious issue on each page in English and in
Bahasa Melayu.

These tests do not replace the sessions. They do not show if a real person
understands the text, finds the next step, or can use their own assistive
technology. Also, a passed test does not mean that the prototype conforms to
WCAG 2.2 AA (memory #2134).
