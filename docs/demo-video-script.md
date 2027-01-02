# Script of the demo video

This is the script of the demo video for the Kaggle submission. The video is 3 minutes long. Each scene shows a page of
the running app. The recording (B-142) and the voice with the subtitles (B-146) use this document.

When you change the script, run `uv run --locked --project ml python tests/docs/check_demo_video.py` from the root folder
of the repo. Then compare each changed fact with its source.

## The timing

The source of the timing is section 11 of the project plan of 16 December 2026. The plan is not in this repo. A part of
the plan can have more than one scene, but each part starts and ends at these times.

| Part in section 11 | Time | Scenes |
| --- | --- | --- |
| Problem and solution | 0:00–0:25 | 1 |
| Donor flow | 0:25–1:05 | 2 |
| Shelter flow and model feedback | 1:05–1:45 | 3, 4 |
| Accessibility and localization | 1:45–2:10 | 5 |
| Validation evidence and sponsor view | 2:10–2:35 | 6, 7 |
| Cost, safety and impact potential | 2:35–3:00 | 8, 9 |

## The competition goals

The goals are the five categories of the judges in [competition.md](competition.md#4-judging). The spoken text of each
scene in a row names the goal.

| Competition goal | Scenes |
| --- | --- |
| Data Science & Modeling | 6 |
| Impact & Viability | 9 |
| Functionality & User Experience | 2 |
| Operating Cost & Margin | 8 |
| Writeup & Demo Video | 9 |

## The rules for the scenes

- Record at 1280x720. Start with the seed data of the demo and with no login.
- Start each scene in a new browser profile. Scene 4 is the exception: it continues in the tab of scene 3, because the
  new campaign stays in that browser.
- The steps show what the viewer sees. Move to the next step when the voice comes to it.
- Before you push a button or fill a field, move the page until the viewer sees it.
- The quoted text of a scene has only the words of the voice. Write each number in words, as the voice reads it.
- A caption is a short text that the video shows on the picture. The voice does not read it.
- A scene has a maximum of 140 spoken words for each minute.
- The photo in scene 3 is `apps/web/public/photos/shelters/selangor-stray-care.jpg`, which is made with AI. The evidence is a
  small PDF file with the text "Demo evidence" and no personal data.
- Do not show the suggestion of cat or dog, because it needs private model files. Select the type of animal by hand.

## The scenes

### Scene 1: One need of one animal

- **Time:** 0:00–0:25
- **Page:** `/en`

1. The Discover page opens with the large photo and the label "Demo".
2. The page moves down to the map with four shelters.
3. The page moves down to the campaign "Vaccines for Milo".
4. The page moves down to the list "Find an animal to help".

> PawKind is a web app for animal shelters, first in Malaysia. We made it for shelters with little time, and donors who
> want to know where the money goes. Each campaign shows one need of one cat or dog. A new campaign needs moderator
> approval before it becomes public. Donors give small gifts. All payments are simulated.

### Scene 2: A donor helps Milo

- **Time:** 0:25–1:05
- **Page:** `/en/campaigns/milo-vaccines`

1. The campaign page of Milo opens with the label "Verified need".
2. The page moves down to "What the money pays for" and "Who verified the need". The raised amount is there too.
3. Push "Donate to Milo".
4. Select RM 50, and push "Continue to check".
5. The page "Check your donation" opens. The page moves down until the viewer sees the amount, the campaign and the
   shelter.
6. The page moves down to the demo QR code. Push "I have paid (simulated)".
7. The receipt opens with "Simulated payment – no real money moves".
8. Push "Follow this animal".
9. Push "Back to the campaign", and move down. The raised amount is RM 50 higher.

> Milo is an invented cat who needs vaccines. His campaign tells what the money pays for, and who verified the need. We
> keep the user experience simple, so a donor needs no account. We select fifty ringgit, and check the amount and the
> campaign. We push the button below the demo QR code. No real money moves, and the app asks for no card details. The
> receipt says that the payment is simulated. We follow Milo, and we go back to the campaign. The raised amount is now
> fifty ringgit higher.

### Scene 3: A shelter makes a campaign

- **Time:** 1:05–1:30
- **Page:** `/en/shelters/demo`

1. The dashboard of the demo shelter opens. Push "New campaign".
2. Add the photo, and push "Continue".
3. Enter the name Kopi, the type Cat, the care need "Dental care" and the target 600.
4. Add the evidence file, and push "Continue".
5. The page "Edit the campaign text" shows the text from the fixed template.
6. Push "Send to the moderator". The dashboard opens, and the page moves down to "Your campaigns" and the status "Waiting
   for review".

> Now we are a shelter, in a demo with no login. We add a photo, the facts, a target and an evidence file. PawKind puts
> the facts into a fixed template. This demo calls no AI for the text. We check the text, and we send it to the
> moderator.

### Scene 4: The moderator decides

- **Time:** 1:30–1:45
- **Page:** `/en/moderation/demo`

1. The review queue opens with "Help Kopi: Dental care" at the top.
2. The page moves down to the facts and the record of the evidence file. The demo shows "The file is not available."
3. Select "Medical care", and push "Approve".
4. The page moves down to "Possible automated sessions" with the example session.

> The moderator reads the facts and the evidence record, and approves. Our bot model flags visits that look automated.
> This one is an example. A model only helps: a person decides.

### Scene 5: High contrast, larger text and Bahasa Melayu

- **Time:** 1:45–2:10
- **Page:** `/en/settings`

1. The page "Accessibility settings" opens.
2. Turn on "High contrast" with the keyboard.
3. Turn on "Larger text" with the keyboard.
4. Push "Discover" in the menu. The page has the high contrast and the larger text.
5. Push "BM" in the menu. The page `/ms` opens in Bahasa Melayu.
6. The page moves down to the campaigns in Bahasa Melayu.

> Each person can change how PawKind looks. We use the keyboard to turn on high contrast and larger text. The change
> applies at once, and it stays on the other pages. The app has two languages, English and Bahasa Melayu. One click
> changes the page to Bahasa Melayu, and our settings stay.

### Scene 6: The model and its test

- **Time:** 2:10–2:27
- **Page:** `/en/help`
- **Caption:** Notebook test set, agreement (QWK): our model 0.375, species and age rule 0.171. The notebook test used a
  photo score. The app uses no photo score.

1. The help page opens.
2. The page moves down to "Labels on campaigns" and the explanation of "Needs extra help".
3. The caption shows on the picture until the end of the scene.

> Our modeling predicts which animals wait long for a home, for this label. On the test set, its agreement is zero point
> three seven five, and a simple rule has zero point one seven one. Accuracy is almost equal.

### Scene 7: A company sponsor

- **Time:** 2:27–2:35
- **Page:** `/en/sponsors`

1. The page "Sponsor animal campaigns" opens at "Recommended for you".
2. Select "Vaccines for Milo" and "Sterilisation for Max".
3. Enter the amount 500, and push "Continue to check".
4. The page "Check your sponsorship" opens, and moves directly down to "Where the money goes". The viewer sees RM 250 for
   each campaign.

> A company sponsor selects two campaigns. PawKind splits one simulated amount evenly between them.

### Scene 8: The cost

- **Time:** 2:35–2:47
- **Page:** `/en`

1. The Discover page opens at the card "Become a sponsor".

The bold sentence is the cost sentence.
[TO DO: replace the cost sentence with the measured cost for each 1,000 active users (B-35)]

> **Our demo's cost estimate is ten to twelve US dollars each month for the database, and low for the app.** We plan
> that company sponsors pay it later.

### Scene 9: Safety, impact and the write-up

- **Time:** 2:47–3:00
- **Page:** `/en/campaigns/milo-vaccines`

1. The campaign page of Milo opens at "Report this campaign".
2. Open the report form, but do not send it.
3. The page moves up to the picture of Milo.

> For safety, each person can report a campaign. The possible impact is funds for verified needs. Simulated gifts do not
> prove it. Our write-up gives the method and limits.

## The sources of the spoken facts

| Scene | Fact | Source |
| --- | --- | --- |
| 1 | PawKind is a web app for animal shelters, and Malaysia is the first market | [writeup.md](writeup.md#pawkind-small-gifts-for-shelter-animals-with-a-verified-need) |
| 1 | We made it for shelters with little time, and for donors who want to know where the money goes. This is a planning assumption, not a research result | [writeup.md](writeup.md#the-problem-and-the-users) |
| 1 | A campaign is for one cat or dog, and a new campaign needs the approval of a moderator before it becomes public | [writeup.md](writeup.md#the-safeguards-against-bots-and-abuse), [architecture.md](architecture.md#overview) |
| 1, 2, 7 | All payments are simulated, and no real money moves | [writeup.md](writeup.md#what-is-simulated) |
| 2 | Milo is invented and needs vaccines. The page tells what the money pays for and who verified the need | [demo_fixtures.json](../services/api/app/seed/demo_fixtures.json), [writeup.md](writeup.md#the-data-and-the-disclosures) |
| 2 | A donor needs no account, and the app asks for no card details | [writeup.md](writeup.md#the-product), [architecture.md](architecture.md#the-api) |
| 2 | The QR code is a demo code, the button below it simulates the payment, and the receipt says that the payment is simulated | [writeup.md](writeup.md#what-is-simulated) |
| 2 | The raised amount is higher after the donation | [architecture.md](architecture.md#the-path-of-one-donation) |
| 3 | The demo shelter needs no login. A shelter adds a photo, the facts and an evidence file | [writeup.md](writeup.md#the-product) |
| 3 | The demo puts the facts into a fixed template, and calls no AI for the text | [writeup.md](writeup.md#the-product), [architecture.md](architecture.md#the-path-of-one-campaign) |
| 4 | The bot model flags visits that look like a bot. A model only helps a person | [writeup.md](writeup.md#the-models) |
| 4 | The flagged session is an invented example | [moderationDemo.ts](../apps/web/lib/moderationDemo.ts) |
| 5 | Each person can change the look, and the browser keeps the choices | [personas.md](personas.md#1-rules-for-all-personas) |
| 5 | The app has English and Bahasa Melayu | [writeup.md](writeup.md#pawkind-small-gifts-for-shelter-animals-with-a-verified-need) |
| 6 | The model predicts a long wait for an adoption, for the label "Needs extra help" | [writeup.md](writeup.md#the-models) |
| 6 | On the test set, the QWK (the agreement) is 0.375 for the model and 0.171 for the species and age rule. The accuracy is 0.358 and 0.354 | [writeup.md](writeup.md#the-validation) |
| 6 | The notebook test used a photo score, and the app uses no photo score | [writeup.md](writeup.md#the-limits), [writeup.md](writeup.md#the-models) |
| 7 | PawKind splits one amount as evenly as possible over the selected campaigns | [writeup.md](writeup.md#what-is-simulated) |
| 8 | The estimate is USD 10 to 12 each month for the database, and low for the web app and the API. It is for the staging environment and is not a measurement | [writeup.md](writeup.md#the-cost) |
| 8 | The plan is that company sponsors pay the running cost in a later version. It is not built | [writeup.md](writeup.md#the-funding-flow) |
| 9 | Each person can report a campaign | [writeup.md](writeup.md#the-safeguards-against-bots-and-abuse) |
| 9 | The simulated donations give no evidence of more real donations | [writeup.md](writeup.md#what-is-simulated) |
