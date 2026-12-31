# Sources of the write-up

This list gives the source of each fact in [writeup.md](writeup.md), the draft of the Kaggle write-up. Daniel uses it to
check the draft before he submits it. When you change a fact in the draft, change its row here. Then run
`uv run --locked --project ml python tests/docs/check_writeup.py` from the root folder of the repo.

## The facts

| Fact | Section | Source |
| --- | --- | --- |
| PawKind is a mobile-first fundraising web app for animal shelters | [Introduction](writeup.md#pawkind-small-gifts-for-shelter-animals-with-a-verified-need) | [README.md](../README.md#pawkind), [architecture.md, Overview](architecture.md#overview) |
| A shelter makes a campaign for one cat or dog, a moderator approves it, and donors give a simulated donation | [Introduction](writeup.md#pawkind-small-gifts-for-shelter-animals-with-a-verified-need) | [architecture.md, Overview](architecture.md#overview) |
| Malaysia is the first market | [Introduction](writeup.md#pawkind-small-gifts-for-shelter-animals-with-a-verified-need) | [personas.md, Rules for all personas](personas.md#1-rules-for-all-personas) |
| The app has English and Bahasa Melayu | [Introduction](writeup.md#pawkind-small-gifts-for-shelter-animals-with-a-verified-need) | [architecture.md, The web app](architecture.md#the-web-app) |
| PawKind has four users, and their needs are planning assumptions, not research results | [The problem and the users](writeup.md#the-problem-and-the-users) | [personas.md, the status at the top](personas.md#personas-and-p0-journeys), [personas.md, Overview](personas.md#2-overview) |
| Shelters and rescuers have little time and need a correct campaign quickly | [The problem and the users](writeup.md#the-problem-and-the-users) | [personas.md, Shelter or rescuer](personas.md#4-shelter-or-rescuer) |
| Donors want to give a small gift and know where the money goes | [The problem and the users](writeup.md#the-problem-and-the-users) | [personas.md, Overview](personas.md#2-overview) |
| Company sponsors want to support campaigns that agree with their causes | [The problem and the users](writeup.md#the-problem-and-the-users) | [personas.md, Company sponsor](personas.md#5-company-sponsor) |
| Moderators must see the evidence and find abuse early | [The problem and the users](writeup.md#the-problem-and-the-users) | [personas.md, Administrator](personas.md#6-administrator) |
| A donor selects RM 5 to RM 10,000, checks the amount and gets a receipt, with no login | [The product](writeup.md#the-product) | [architecture.md, The path of one donation](architecture.md#the-path-of-one-donation) |
| A shelter adds a photo, the facts and an evidence file | [The product](writeup.md#the-product) | [architecture.md, The path of one campaign](architecture.md#the-path-of-one-campaign) |
| Gemini selects a fixed template and code puts in the facts, so the draft cannot have an invented fact | [The product](writeup.md#the-product) | [architecture.md, The workflows](architecture.md#the-workflows) |
| Gemini can translate the text. Rules and a second model call check it. After a failed check, only the original text stays | [The product](writeup.md#the-product) | [architecture.md, The workflows](architecture.md#the-workflows) |
| The shelter copies the texts for Facebook, Instagram and TikTok. PawKind does not post | [The product](writeup.md#the-product) | [architecture.md, The workflows](architecture.md#the-workflows) |
| The demo shelter and the demo moderator need no login. A new demo campaign stays in the browser | [The product](writeup.md#the-product) | [architecture.md, The web app](architecture.md#the-web-app) |
| The demo calls no AI for the draft or the translation | [The product](writeup.md#the-product) | [architecture.md, The path of one campaign](architecture.md#the-path-of-one-campaign) |
| No real money moves | [What is simulated](writeup.md#what-is-simulated) | [architecture.md, Overview](architecture.md#overview) |
| The DuitNow QR code is a demo code | [What is simulated](writeup.md#what-is-simulated) | [architecture.md, What is simulated](architecture.md#what-is-simulated-and-what-the-mvp-does-not-have) |
| The API has no payment provider and accepts no card data | [What is simulated](writeup.md#what-is-simulated) | [architecture.md, The API](architecture.md#the-api) |
| The app marks the receipt as simulated | [What is simulated](writeup.md#what-is-simulated) | [architecture.md, The path of one donation](architecture.md#the-path-of-one-donation), [personas.md, Rules for all personas](personas.md#1-rules-for-all-personas) |
| A sponsorship is one amount, split as evenly as possible in whole sen, and does not change the raised amounts | [What is simulated](writeup.md#what-is-simulated) | [sponsorshipParts.ts, `splitAmount`](../apps/web/lib/sponsorshipParts.ts), [architecture.md, The API](architecture.md#the-api) |
| The raised amount is the sum of the simulated donations | [What is simulated](writeup.md#what-is-simulated) | [architecture.md, The API](architecture.md#the-api) |
| All donations are simulated, so no evidence of an increase in real donations exists | [What is simulated](writeup.md#what-is-simulated) | [architecture.md, What is simulated](architecture.md#what-is-simulated-and-what-the-mvp-does-not-have) |
| Donors and company sponsors pay in the simulated flow. A donation goes to one campaign, and a sponsorship to one or more | [The funding flow](writeup.md#the-funding-flow) | [architecture.md, The API](architecture.md#the-api), [personas.md, Company sponsor](personas.md#5-company-sponsor) |
| Plan for a later version, not built: the full gift goes directly to the shelter, and company sponsors pay the running cost | [The funding flow](writeup.md#the-funding-flow) | [architecture.md, The plan for real money](architecture.md#the-plan-for-real-money) |
| A model only helps a person. It never publishes, hides, rejects or moves a campaign, and never stops a donation | [The models](writeup.md#the-models) | [architecture.md, The models](architecture.md#the-models), [architecture.md, Overview](architecture.md#overview) |
| The adoption-wait model predicts a long wait, only for the label "Needs extra help" | [The models](writeup.md#the-models) | [architecture.md, The models](architecture.md#the-models), [ml/models/README.md, The adoption-wait model](../ml/models/README.md#the-adoption-wait-model) |
| The cat or dog model suggests the type. The gate first refuses photos with no cat or dog | [The models](writeup.md#the-models) | [architecture.md, The models](architecture.md#the-models) |
| The shelter can always change the type | [The models](writeup.md#the-models) | [results-species-gate.md, The method](../ml/notebooks/results-species-gate.md#the-method) |
| The bot model flags visits for the moderator | [The models](writeup.md#the-models) | [architecture.md, The models](architecture.md#the-models) |
| The app does not use the photo model. The notebook of the adoption-wait model uses its score as an input | [The models](writeup.md#the-models) | [architecture.md, The models](architecture.md#the-models), [licenses.md, Models that PawKind trained](licenses.md#models-that-pawkind-trained) |
| The photo model, the cat or dog model and the gate are linear models on frozen DINOv2 small | [The models](writeup.md#the-models) | [results-real-data.md, Notebook 03](../ml/notebooks/results-real-data.md#notebook-03-photo-model), [ml/notebooks/README.md](../ml/notebooks/README.md#ml-notebooks), [results-species-gate.md, The method](../ml/notebooks/results-species-gate.md#the-method) |
| The validation set selected the settings, and the test set is separate | [The validation](writeup.md#the-validation) | [results-real-data.md, Notebook 03](../ml/notebooks/results-real-data.md#notebook-03-photo-model), [results-real-data.md, Notebook 04](../ml/notebooks/results-real-data.md#notebook-04-adoption-wait-model), [results-real-data.md, Notebook 06](../ml/notebooks/results-real-data.md#notebook-06-cat-or-dog-model), [ml/notebooks/README.md](../ml/notebooks/README.md#ml-notebooks) |
| Near-duplicate photos stay in one set (photo model) | [The validation](writeup.md#the-validation) | [results-real-data.md, Notebook 02](../ml/notebooks/results-real-data.md#notebook-02-baselines), [results-real-data.md, Notebook 03](../ml/notebooks/results-real-data.md#notebook-03-photo-model) |
| All animals of one rescuer stay in one set (adoption-wait model and cat or dog model) | [The validation](writeup.md#the-validation) | [results-real-data.md, Notebook 04](../ml/notebooks/results-real-data.md#notebook-04-adoption-wait-model), [results-real-data.md, Notebook 06](../ml/notebooks/results-real-data.md#notebook-06-cat-or-dog-model) |
| Photo model: 6,939 / 1,487 / 1,486 photos, test RMSE 17.873 against 21.059 of the mean score | [The validation](writeup.md#the-validation) | [results-real-data.md, Notebook 03](../ml/notebooks/results-real-data.md#notebook-03-photo-model) |
| Adoption-wait model: 10,502 / 2,243 / 2,248 animals | [The validation](writeup.md#the-validation) | [results-real-data.md, Notebook 04](../ml/notebooks/results-real-data.md#notebook-04-adoption-wait-model) |
| Adoption-wait model: test QWK 0.375 against 0.171, and accuracy 0.358 against 0.354 of the species and age rule | [The validation](writeup.md#the-validation) | [results-real-data.md, Notebook 04](../ml/notebooks/results-real-data.md#notebook-04-adoption-wait-model) |
| Cat or dog model: 10,205 / 2,187 / 2,186 animals, test accuracy 0.9982, goal 0.95, no baseline | [The validation](writeup.md#the-validation) | [results-real-data.md, Notebook 06](../ml/notebooks/results-real-data.md#notebook-06-cat-or-dog-model) |
| Bot model: 3,600 / 1,200 / 1,200 synthetic visits | [The validation](writeup.md#the-validation) | [bot-manifest.json, key `sizes`](../ml/models/bot-manifest.json), [bot-manifest.json, key `data`](../ml/models/bot-manifest.json) |
| Bot model: test precision 0.942 against 0.731, and recall 0.938 against 0.676 of the fixed rules | [The validation](writeup.md#the-validation) | [bot-manifest.json, key `test_metrics`](../ml/models/bot-manifest.json) |
| The 95 % intervals do not overlap for the photo RMSE and the adoption-wait QWK | [The validation](writeup.md#the-validation) | [results-real-data.md, Notebook 03](../ml/notebooks/results-real-data.md#notebook-03-photo-model), [results-real-data.md, Notebook 04](../ml/notebooks/results-real-data.md#notebook-04-adoption-wait-model) |
| QWK is the quadratic weighted kappa, on ordered classes | [The validation](writeup.md#the-validation) | [ml/notebooks/README.md](../ml/notebooks/README.md#ml-notebooks), [results-real-data.md, Notebook 04](../ml/notebooks/results-real-data.md#notebook-04-adoption-wait-model) |
| The gate gave no suggestion for all 24 test photos without a cat or dog. Without the gate, 10 got one | [The validation](writeup.md#the-validation) | [results-species-gate.md, Results on the held-out photos](../ml/notebooks/results-species-gate.md#results-on-the-held-out-photos) |
| The adoption-wait model has almost the same accuracy as the rule, but a better order | [The limits](writeup.md#the-limits) | [results-real-data.md, Notebook 04](../ml/notebooks/results-real-data.md#notebook-04-adoption-wait-model) |
| 46.8 % of the marked test animals had a long wait, and the model finds 54.1 % of the animals with a long wait | [The limits](writeup.md#the-limits) | [results-real-data.md, Notebook 04](../ml/notebooks/results-real-data.md#notebook-04-adoption-wait-model), [adoption-manifest.json, key `high_wait_test`](../ml/models/adoption-manifest.json) |
| In the app, the adoption-wait model gets no age and no photo score, and uses fixed values | [The limits](writeup.md#the-limits) | [`__init__.py` of the adoption model, `neutral_age` and `needs_extra_help`](../services/api/app/adoption/__init__.py), [predict.py, `photo_score_fill`](../services/api/app/adoption/predict.py), [ml/models/README.md, The adoption-wait model](../ml/models/README.md#the-adoption-wait-model) |
| The quality with these fixed values is not measured. The test used the features in the manifest | [The limits](writeup.md#the-limits) | [adoption-manifest.json, keys `features` and `photo_score_used`](../ml/models/adoption-manifest.json), [results-real-data.md, Notebook 04](../ml/notebooks/results-real-data.md#notebook-04-adoption-wait-model) |
| For animals of 0 to 3 months, the mean absolute error of the model is larger than that of the rule | [The limits](writeup.md#the-limits) | [results-real-data.md, Notebook 04](../ml/notebooks/results-real-data.md#notebook-04-adoption-wait-model) |
| The photo model pulls its predictions to the middle | [The limits](writeup.md#the-limits) | [results-real-data.md, Notebook 03](../ml/notebooks/results-real-data.md#notebook-03-photo-model) |
| The training data of the bot model is synthetic | [The limits](writeup.md#the-limits) | [bot-manifest.json, key `data`](../ml/models/bot-manifest.json), [ml/notebooks/README.md](../ml/notebooks/README.md#ml-notebooks) |
| The test of the gate is small, and an animal that looks like a cat or a dog can still pass | [The limits](writeup.md#the-limits) | [results-species-gate.md, Limits](../ml/notebooks/results-species-gate.md#limits) |
| A moderator must approve a new shelter before it can publish | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [authz.md, Sign-up and review](authz.md#sign-up-and-review) |
| A moderator must approve each new campaign before it becomes public | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [architecture.md, Overview](architecture.md#overview) |
| The moderator sees the evidence file | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [architecture.md, The path of one campaign](architecture.md#the-path-of-one-campaign) |
| The moderator sees a mark for the same story or the same photo file | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [abuse-controls.md, Duplicate checks](abuse-controls.md#duplicate-checks-b-33) |
| The API limits the requests for each address: 60 donations in 10 minutes | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [abuse-controls.md, Rate limits](abuse-controls.md#rate-limits-b-33) |
| A separate limit for each web visitor is not proven on the live demo | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [security-review.md, Findings, SR-01](security-review.md#findings) |
| The same donation request, sent again, adds no second donation | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [architecture.md, The path of one donation](architecture.md#the-path-of-one-donation) |
| The bot model reads anonymous visit events. Each deploy runs a purge of the events older than 30 days | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [event-log.md, Retention](event-log.md#retention-30-days), [purge.py](../services/api/app/events/purge.py), [migrate-and-seed.sh](../services/api/migrate-and-seed.sh) |
| A flag never blocks a donation | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [abuse-controls.md, The bot check](abuse-controls.md#the-bot-check-of-the-moderator-queue-sr-03) |
| Each person can report a campaign, and the moderator decides again | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [architecture.md, The path of one campaign](architecture.md#the-path-of-one-campaign) |
| The API keeps an audit record of each decision of a moderator | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [authz.md, Review queue and reports](authz.md#review-queue-and-reports-b-26) |
| A script with many addresses can still add simulated donations | [The safeguards](writeup.md#the-safeguards-against-bots-and-abuse) | [security-review.md, Findings, SR-09](security-review.md#findings) |
| The staging environment is also the live demo | [The cost](writeup.md#the-cost) | [README.md, Staging](../README.md#staging), [submission-checklist.md, The items of the plan](submission-checklist.md#the-items-of-the-plan) |
| Prices: Cloud SQL USD 10 to 12 each month, Cloud Run low and pay per request, images USD 0.10 for each GB. They are approximate | [The cost](writeup.md#the-cost) | [deploy.md, table of the resources](deploy.md#deploy-to-staging-gcp) |
| Demo alarms: about USD 0.40 each month with free credits, about USD 3.50 without them | [The cost](writeup.md#the-cost) | [deploy.md, The cost of the alarms](deploy.md#14f-the-cost-of-the-alarms) |
| Budget alarm at USD 30 each month | [The cost](writeup.md#the-cost) | [deploy.md, table of the resources](deploy.md#deploy-to-staging-gcp) |
| The app models run in the API | [The cost](writeup.md#the-cost) | [architecture.md, The models](architecture.md#the-models) |
| Only Gemini is a paid model | [The cost](writeup.md#the-cost) | [README.md, the worker of the AI drafts](../README.md#optional-the-worker-of-the-ai-drafts), [licenses.md, Models from other sources](licenses.md#models-from-other-sources) |
| A campaign has one draft job | [The cost](writeup.md#the-cost) | [abuse-controls.md, The shelter editor](abuse-controls.md#the-shelter-editor-b-33-t3) |
| A campaign has one job for the share texts. A retry of a failed job, or a change of its links, can run it again | [The cost](writeup.md#the-cost) | [authz.md, The Share kit of a campaign](authz.md#the-share-kit-of-a-campaign-b-139), [share_kit_job.py](../services/api/app/shelter_campaigns/share_kit_job.py) |
| Each job starts with a maximum of three tries, and the database keeps the results | [The cost](writeup.md#the-cost) | [architecture.md, The workflows](architecture.md#the-workflows) |
| Without Gemini, the app uses the standard templates and the original text | [The cost](writeup.md#the-cost) | [architecture.md, The workflows](architecture.md#the-workflows) |
| The two PetFinder.my datasets come from Kaggle, only for this competition | [The data and the disclosures](writeup.md#the-data-and-the-disclosures) | [licenses.md, Data from Kaggle](licenses.md#data-from-kaggle), [ml/notebooks/README.md, The data and its rules](../ml/notebooks/README.md#the-data-and-its-rules) |
| PawKind did not scrape PetFinder.my | [The data and the disclosures](writeup.md#the-data-and-the-disclosures) | [submission-checklist.md, the row "No scraping"](submission-checklist.md#the-items-of-the-plan) |
| The data and the model weights that it trained are not in the public repo | [The data and the disclosures](writeup.md#the-data-and-the-disclosures) | [architecture.md, The models](architecture.md#the-models), [licenses.md, Models that PawKind trained](licenses.md#models-that-pawkind-trained) |
| 938 Commons photos, with open licenses or in the public domain, train and test the gate, and the repo lists the author and the license of each | [The data and the disclosures](writeup.md#the-data-and-the-disclosures) | [licenses.md, Photos of the cat or dog gate](licenses.md#photos-of-the-cat-or-dog-gate) |
| The code of PawKind made the 6,000 synthetic visits | [The data and the disclosures](writeup.md#the-data-and-the-disclosures) | [licenses.md, Data that PawKind made](licenses.md#data-that-pawkind-made), [bot-manifest.json, key `data`](../ml/models/bot-manifest.json) |
| The demo shelters, animals, campaigns and donations are invented and have the label "Demo" | [The data and the disclosures](writeup.md#the-data-and-the-disclosures) | [architecture.md, What is simulated](architecture.md#what-is-simulated-and-what-the-mvp-does-not-have) |
| The two large photos on the first page and the demo shelter photos are made with AI | [The data and the disclosures](writeup.md#the-data-and-the-disclosures) | [licenses.md, Photos of the app](licenses.md#photos-of-the-app) |
| PawKind uses the ONNX Community export of DINOv2 small from Meta AI. No Kaggle data goes to Gemini | [The data and the disclosures](writeup.md#the-data-and-the-disclosures) | [licenses.md, Models from other sources](licenses.md#models-from-other-sources) |
| The cat or dog suggestion works on the live demo only after the private files are installed | [The data and the disclosures](writeup.md#the-data-and-the-disclosures) | [deploy.md, Upload the cat-or-dog model](deploy.md#12f-upload-the-cat-or-dog-model) |
| The address of the live demo | [The links](writeup.md#the-links) | [README.md, Staging](../README.md#staging) |
| The address of the public repo | [The links](writeup.md#the-links) | [submission-checklist.md, the row "Public GitHub repository"](submission-checklist.md#the-items-of-the-plan) |

## The open marks

Each open mark in the draft has the form `[TO DO: ...]`. The check script prints all of them. Replace each mark before
the submission, and add a row for the new fact to the table above.

| Open mark | Who or what gives the fact |
| --- | --- |
| Measured hosting and AI cost for each 1,000 active users | The cost measurement, when the app is done (B-35) |
| Expected funds for each 1,000 active users | No source exists. Daniel decides how to estimate them |
| The models that run on the live demo at the submission | The tester checks the live demo. The cat or dog model also needs the approval of Daniel ([deploy.md](deploy.md#12f-upload-the-cat-or-dog-model)) |
| Link to the public Kaggle notebook | The coder makes the notebook (B-38), and Daniel publishes it |
| Link to the demo video | The coder makes the video (B-135, B-142, B-146), and Daniel uploads it |
| License of the code | Daniel selects it (B-227) |
