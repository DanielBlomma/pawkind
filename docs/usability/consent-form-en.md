# Consent form: usability test of the PawKind prototype

The facilitator gives this form to the test person before the session, on
paper or on the screen. The form is also available in
[Bahasa Melayu](consent-form-ms.md). The two forms have the same consent items
and the same data table.

- **Source:** [docs/task-scripts.md](../task-scripts.md), section 4 (consent
  and data plan).
- **Status:** a proposal. The open items of
  [Daniel must confirm](../task-scripts.md#daniel-must-confirm) (the storage
  service, the dates and the legal review) apply to this form. Daniel fills in
  the contact details before use.

---

## Information for the test person

1. **The purpose.** We test a prototype of a fundraising app for animal
   shelters. The test examines the app, not you.
2. **No real money.** All payments in the app are simulated. No real money
   moves. Never enter real card data.
3. **Voluntary.** You decide if you take part. You can stop at any time,
   without a reason. After the session, you can ask Daniel to delete your data.
4. **Your data.** The table below tells which data we keep, where, who can see
   it and for how long.
5. **Contact.** For questions and for a deletion request, contact Daniel:
   ______________________ (Daniel fills in the contact details).

## Consent

Give a separate answer for each item. You must answer "Yes" to the first two
items to take part. The other items are your choice. A "No" does not change
the session.

| Item | Necessary | Yes | No |
|---|---|---|---|
| I am 18 years or older. | Yes | ☐ | ☐ |
| I take part in the test session. | Yes | ☐ | ☐ |
| The team records the screen during the session. | No | ☐ | ☐ |
| The team records my voice during the session. | No | ☐ | ☐ |
| The team can use my words as an anonymous quote in the findings. | No | ☐ | ☐ |

We record only "18 years or older: yes", not your age. We do not record your
face on video.

| | |
|---|---|
| Name | |
| Date | |
| Signature | |
| Code (Daniel fills it in) | P__ |

## The data, the storage location and the retention time

| Data | Why | Storage location | Who can access | Retention time |
|---|---|---|---|---|
| Name and contact details | To arrange the session and to answer a deletion request | Daniel's private research folder: an encrypted storage, never the repo, the demo app or a Kaggle notebook | Daniel | Deleted on 31 May 2027 |
| Signed consent form | Proof of the consent | Daniel's private research folder | Daniel | Deleted on 31 May 2027 |
| The key from the name to the code (P1 to P8) | To delete the data of one person on request | Daniel's private research folder | Daniel | Deleted on 31 May 2027 |
| Screen and voice recordings (only with consent) | To examine a barrier again | Daniel's private research folder. A remote session records locally, not in the cloud of the video call service. | Daniel | Deleted 30 days after the session |
| Session notes with the code (P1 to P8), not the name | To find and rank the barriers | Daniel's private research folder | Daniel, and the team for the analysis | Deleted on 31 May 2027 |
| The setup: device, browser, assistive technology, settings and language | To repeat a barrier | In the session notes | Daniel, and the team for the analysis | Deleted with the session notes |
| Data typed into the prototype | Necessary for the tasks | The browser on the test device, in the keys of the rows below. A simulated donation and a simulated sponsorship also add one record to the demo database (rows below). | The test person, on the test device | The rows below give the retention time of each key. A record of a simulated donation or a simulated sponsorship stays in the demo database until the facilitator resets the demo data after the session. |
| Browser preferences of the prototype: theme, larger text, simplified view and reduced motion | The prototype applies the choices of the test person | The localStorage of the browser on the test device, keys `pawkind-theme`, `pawkind-text-size`, `pawkind-view` and `pawkind-motion`. The prototype does not send them to a server. | The test person, on the test device | The demo data reset does not remove them. At the end of the session, the facilitator removes them, if the test person agrees. Else they stay until the test person removes them or clears the browser data. |
| The language of the prototype (`en` or `ms`) | The prototype shows the language that the test person selected | The URL (`/en` or `/ms`) and the `NEXT_LOCALE` session cookie of the browser on the test device. The browser sends both to the prototype server with each request. | The test person on the test device, and the prototype server when it gets a request | The prototype server does not store the language. The browser removes the cookie when it closes. |
| The animals that the test person follows in the prototype: only the animal ids, for example `milo` | The receipt shows if the test person follows the animal, also after a reload | The localStorage of the browser on the test device, key `pawkind-follows`. The prototype does not send it to a server. No name, no contact details. | The test person, on the test device | The demo data reset does not remove it. At the end of the session, the facilitator removes it, if the test person agrees. Else it stays until the test person removes it or clears the browser data. |
| Simulated sponsorships of the prototype: the reference, the amount, the selected campaigns with the part of each, and the date | The prototype shows the confirmation and the sponsor dashboard after a simulated sponsorship, also after a reload | The sessionStorage of the browser tab on the test device, key `pawkind-sponsorships`. The confirmation URL sends the reference, and the review URL sends the selected campaigns, the amount and a random key to the prototype server. Confirm records the amount, the campaigns, the date and the key in the demo database. No company name, no contact details and no card data. | The test person, on the test device, and the prototype server when it gets a request | The browser removes the key when the tab closes. The record stays in the demo database until the facilitator resets the demo data after the session. It has no personal data and no link to you. |
| Simulated donation receipts of the prototype: the receipt reference, the campaign, the amount and the date | The prototype shows the receipt after a simulated donation, also after a reload | The sessionStorage of the browser tab on the test device, key `pawkind-receipts`. The receipt URL sends the receipt reference to the prototype server. Confirm records the campaign, the amount, the date and a random key in the demo database, and the raised amount of the campaign increases. No name, no contact details and no card data. | The test person, on the test device, and the prototype server. Each user of the prototype sees the amount in the raised amount of the campaign, and for a campaign of the demo shelter also in its donation list. | The browser removes the key when the tab closes. The record stays in the demo database until the facilitator resets the demo data after the session. It has no personal data and no link to you. |
| Demo campaigns and demo updates of the demo shelter: the animal name, type, age, care need, funding target, the name of the evidence file, a small copy of the photo, the campaign text, the update text with its campaign, date and optional small photo, the status (Draft, Waiting for review, Published or Rejected) and the reason of the demo moderator for a rejected item | The demo shelter dashboard, the demo moderator and the campaign page show the same demo data in each tab of the browser, also after a reload | The localStorage of the browser on the test device, key `pawkind-demo`. The evidence file itself stays in the page memory until the save, and only its name is kept. The prototype never sends the demo data to a server. To suggest cat or dog, the new campaign form sends a small JPEG copy of the photo to the prototype server each time it asks for a suggestion; the server does not keep the photo. No name or contact details of a person. | The test person, on the test device | The prototype server does not store them. The data stays in the browser after the tab closes. After the session, the facilitator pushes "Reset demo" on the demo shelter dashboard, which removes the `pawkind-demo` key. The [removal steps](../task-scripts.md#remove-the-browser-preferences) also remove it. |
| The text that you type in a draft, before the automatic save keeps it | A reload just after a key, or after a failed save, keeps the text | The sessionStorage of the browser tab on the test device, keys `pawkind-draft-copy-{id}`. The keys also have the language of the text. After you change the text in step 3 of a new campaign, they also have the number of text changes, so that a reload finds the newest text. A saved demo draft has no copy. | The test person, on the test device | The browser removes the keys when the tab closes. |
| The last new demo campaign that the browser could not save, for example because its storage is full: a random campaign id, the animal name, type, age, care need, funding target, the name and the type of the evidence file, a small copy of the photo, the SHA-256 hash of the photo file if the browser can calculate it, the campaign text, the number of text changes after you change the text in step 3, and the language (`en` or `ms`) of the facts and of the text | A reload opens step 3 again with the same photo, facts and text | The sessionStorage of the browser tab on the test device, key `pawkind-demo-unsaved`. The browser keeps the number of text changes to find the newest text after a reload. The prototype does not send it to a server. | The test person, on the test device | The prototype removes the key after a successful save of the campaign. "Reset demo" removes the key and the copy of its text in the tab where the facilitator pushes it. Else the browser removes the key when the tab closes. |
| The anonymous session id of the browser tab: a random uuid | The bot check groups the events of one tab | The sessionStorage of the browser tab on the test device, key `pawkind-visit`. The browser sends it to the prototype server with each donation, click and share. It has no link to you, an account or the device. | The test person, on the test device, and the prototype server | The browser removes the key when the tab closes. |
| The anonymous event log: the session id, the type (donation, click or share), the time, the campaign, the amount of a donation, the class of the browser (browser, automation or unknown) and a salted hash of the IP address | The bot check flags a session for the moderator | The demo database. No clear IP address, no full browser name, no name and no contact details. | The team | An automatic daily run deletes the event after it is 30 days old. This is normally not later than 31 days after the event. If a daily run fails, the next run that works deletes each event that is then more than 30 days old. It has no personal data and no link to you. |
| Anonymous findings: barriers, completion rates, sample size, quotes with consent | To correct the design and to report the result | `docs/` in the public repo | Everybody | Kept |

**Data that we never collect:** age, disability, health, nationality or ethnic
origin, real card or bank data, and photos of the test person.
