# PawKind: small gifts for shelter animals with a verified need

PawKind is a mobile-first fundraising web app for animal shelters. A shelter makes a campaign for one cat or dog, a
moderator approves it, and donors give a simulated donation. The need of a new campaign is verified when a moderator
approves it with a stored evidence file. Malaysia is the first market. The app has English and Bahasa Melayu.

## The problem and the users

We designed PawKind for four users. Their needs are our planning assumptions, not research results.

- **Shelters and rescuers** have little time and need a correct campaign quickly.
- **Donors** want to give a small gift and know where the money goes.
- **Company sponsors** want to support campaigns that agree with their causes.
- **Moderators** must see the evidence and find abuse early.

## The product

A donor finds a campaign, selects RM 5 to RM 10,000, checks the amount and gets a receipt. No login is necessary.

A shelter adds a photo, the facts and an evidence file. Google Gemini can select one of our fixed templates for the
campaign text, and code puts in the facts of the shelter. Thus the draft cannot have an invented fact. Gemini can also
translate the text to the other language. Rules and a second model call check each translation. If a check fails,
donors see only the original text.

The shelter also gets texts for Facebook, Instagram and TikTok, and copies them. PawKind does not post on social
networks.

Judges can open the demo shelter and the demo moderator without a login. A new demo campaign stays in the browser and
calls no AI for its draft or translation.

## What is simulated

**No real money moves in PawKind.** These parts are simulated:

- **Donations.** The DuitNow QR code is a demo code, and the card method accepts no card data. There is no payment
  provider. The app marks the receipt as simulated.
- **Company sponsorships.** One amount is split as evenly as possible, in whole sen, over the selected campaigns. It does
  not change the raised amounts.

The raised amount of a campaign is the sum of its simulated donations. All donations are simulated, so we have no
evidence that PawKind increases real donations. We do not claim it.

## The funding flow

In the simulated flow, donors and company sponsors pay. A donation goes to one campaign of a shelter. A sponsorship goes
to one or more campaigns.

This is our plan for real money in a later version. It is not built:

- The full gift of a donor goes directly to the shelter. PawKind keeps no part of it.
- Company sponsors pay the running cost of PawKind.

## The models

A model only helps a person. It never publishes, hides, rejects or moves a campaign, and it
never stops a donation.

- **Adoption-wait model.** It predicts if an animal waits a long time for an adoption. The app uses it only for the
  label "Needs extra help".
- **Cat or dog model.** It suggests the type of animal for a new campaign photo. A second small model, the gate, stops
  the suggestion when it finds no cat or dog. The shelter can always select the type.
- **Bot model.** It flags visits that look like a bot, for the moderator.
- **Photo model.** It predicts a photo score. The app does not use this model. The notebook of the adoption-wait
  model uses the score as an input.

The photo model, the cat or dog model and the gate are small linear models on the frozen image model DINOv2 small.

## The validation

We selected the settings on a validation set and measured on a separate test set. The split keeps near-duplicate photos
together for the photo model, and all animals of one rescuer together for the adoption-wait and cat or dog models.

| Model | Train / validation / test | Test metric | Best baseline | Model |
| --- | --- | --- | --- | --- |
| Photo | 6,939 / 1,487 / 1,486 photos | RMSE (lower is better) | 21.059, mean score | 17.873 |
| Adoption-wait | 10,502 / 2,243 / 2,248 animals | QWK (higher is better) | 0.171, species and age rule | 0.375 |
| Adoption-wait | the same | Accuracy | 0.354, the same rule | 0.358 |
| Cat or dog | 10,205 / 2,187 / 2,186 animals | Accuracy | no baseline, goal 0.95 | 0.9982 |
| Bot | 3,600 / 1,200 / 1,200 synthetic visits | Precision | 0.731, fixed rules | 0.942 |
| Bot | the same | Recall | 0.676, fixed rules | 0.938 |

QWK (quadratic weighted kappa) measures the agreement on ordered classes. For the photo RMSE and the adoption-wait
QWK, the 95 % intervals of the model and the baseline do not overlap.

The gate gave no suggestion for all 24 test photos without a cat or dog. Without the gate, 10 of them got a wrong
suggestion.

### The limits

- **The adoption-wait model has almost the same accuracy as the simple rule.** Its agreement on the ordered wait
  classes is better. Of the test animals that it marks as a long wait, 46.8 % truly had one. It finds 54.1 % of the
  animals with a long wait.
- **The app gives this model less data than the test did.** The app gives it no photo score, and it gives an age
  only when the shelter wrote a clear one. The model uses a fixed value for each missing one. We did not measure its
  quality in the app.
- **For animals of 0 to 3 months**, the mean absolute error of the model is larger than that of the rule.
- **The photo model pulls its predictions to the middle**, away from very high and very low scores.
- **The training data of the bot model is synthetic.** Its results do not prove the quality on real visits.
- **The test of the gate is small.** An animal that looks like a cat or a dog can still pass.

## The safeguards against bots and abuse

- A moderator must approve a new shelter before it can publish, and each new campaign before it becomes public.
- The moderator sees the evidence file, and a mark when another campaign has the same story or the same photo file.
- The API limits the requests for each address, for example 60 donations in 10 minutes. We did not yet prove on the live
  demo that each web visitor has a separate limit.
- The same donation request, sent again, adds no second donation.
- The bot model reads anonymous visit events. A flag never blocks a donation. Each deploy runs a purge, which deletes
  events older than 30 days.
- Each person can report a campaign. The moderator then decides again.
- The API keeps an audit record of each decision of a moderator.

A script with many addresses can still add simulated donations.

## The cost

These prices are estimates for our staging environment, which is also the live demo. They are not a measurement.

| Part | Approximate cost |
| --- | --- |
| Database (Cloud SQL) | USD 10 to 12 each month |
| Web app and API (Cloud Run) | Low, pay per request |
| Container images | USD 0.10 for each GB |
| Demo alarms | About USD 0.40 each month with free credits, about USD 3.50 without them |

We have a budget alarm at USD 30 each month.

The app models run in our API, so they need no paid model service. Only Gemini is a paid model. We limit its cost:

- A campaign has one draft job and one job for the share texts. A retry of a failed share job, or a change of its links,
  can run that job again.
- Each job starts with a maximum of three tries.
- A public campaign page reads saved data and makes no Gemini call.
- The app also works without Gemini. It then uses the standard templates and the original text.

[TO DO: measured hosting and AI cost for each 1,000 active users]

[TO DO: expected funds for each 1,000 active users, to compare with the cost]

## The data and the disclosures

- **PetFinder.my data.** We use the Pawpularity and Adoption Prediction datasets from Kaggle, only for this
  competition. We did not scrape PetFinder.my. The data and the model weights that it trained are not in the public
  repo.
- **Wikimedia Commons.** 938 photos, with open licenses or in the public domain, train and test the gate. The repo
  lists the author and the license of each photo.
- **Synthetic data.** Our code made the 6,000 visits for the bot model.
- **Demo data.** The demo shelters, animals, campaigns and donations are invented. The app shows the label "Demo".
- **AI photos.** The two large photos on the first page and the demo shelter photos are made with AI.
- **Other models.** We use the ONNX Community export of DINOv2 small from Meta AI, and Google Gemini. No Kaggle data
  goes to Gemini.
- **Live demo.** The cat or dog suggestion works only after we install its private model files.
  [TO DO: the models that run on the live demo at the submission]

## The links

- [Live demo](https://pawkind-web-k3plsgdxoq-as.a.run.app/en)
- [Public repo with the code and the documents](https://github.com/DanielBlomma/pawkind)
- [TO DO: link to the public Kaggle notebook]
- [TO DO: link to the demo video]
- [TO DO: license of the code]
