# Sources and licenses

This list gives the source, the author and the license of each dataset, model and asset of PawKind. It is
for a judge or a developer who wants to know what PawKind uses, and what is permitted.

- **How we read the licenses:** we opened the source pages on 29 December 2026.
- **"In git"** tells if the file is in this public repository.
- **"Can publish"** tells if PawKind can show or share the item in public.
- **"Not confirmed"** means that we found no source for a license or an origin. We do not guess. The section
  [Not confirmed](#not-confirmed) has all these items.
- **"PawKind"** as the author means that the team made the item for this project. Its license is the license of
  the code.

## The code

The human owner has not selected the license of the code yet, so the repository has no `LICENSE` file. The
competition needs a license that OSI approves and that permits commercial use
([competition.md](competition.md), section 5).

The packages that the code uses are not in git. Their names and versions are in `pnpm-lock.yaml` and in the
`uv.lock` files, and each package has its own license.

## Datasets

### Data from Kaggle

The two datasets come from PetFinder.my. PawKind downloads them as the starter data of the competition
PetFinder.my - AI Fur Good. Sections 8, 9 and 10 of [competition.md](competition.md) have the rules.

| Dataset | Use in PawKind | Source | Author | License | In git | Can publish |
| --- | --- | --- | --- | --- | --- | --- |
| PetFinder.my Pawpularity Contest | Trains and tests the photo model and its two baselines (notebooks 01, 02 and 03) | [Fur Good data](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data), [Pawpularity data](https://www.kaggle.com/competitions/petfinder-pawpularity-score/data) | PetFinder.my | "Subject to Competition Rules". Non-commercial use only | No | No |
| PetFinder.my Adoption Prediction | Trains and tests the adoption-wait model and the cat or dog model (notebooks 04 and 06) | [Fur Good data](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data), [Adoption Prediction data](https://www.kaggle.com/competitions/petfinder-adoption-prediction/data) | PetFinder.my | "Subject to Competition Rules". Non-commercial use only | No | No |

The notebooks make more files from this data. They have the same rules: they are not in git, and PawKind does not
publish them.

- From the Pawpularity data: `duplicate_groups.csv` and `split.csv` in `ml/data`.
- From the Adoption Prediction data: `adoption-photo-scores-*.csv` and `species-embeddings-*.npz` in `ml/data`.
  One `species-embeddings` file has the values of the Commons photos below. It is also not in git.
- The executed notebooks in `ml/notebooks/output`. The notebooks in git have no output.

The manifests in `ml/models` and the result files in `ml/notebooks` have only counts and metrics of this data.

### Photos of the cat or dog gate

The gate is the small model that finds a photo with no cat or dog. The API then gives no suggestion of the type, and
the shelter can still select the type. Its 942 photos come from
[Wikimedia Commons](https://commons.wikimedia.org/). [`photos.csv`](../ml/species-gate/photos.csv) gives the source
page, the author and the license of each photo. The [README](../ml/species-gate/README.md) tells how we
selected them.

| Group | Use in PawKind | In git | Can publish |
| --- | --- | --- | --- |
| 916 photos of the set `fit` | Train and tune the gate | No. Notebook 06 downloads them | Yes, with the author and the license of each photo. Two photos are [not confirmed](#not-confirmed) |
| 26 photos of the set `test` | Test the gate, and the API tests | Yes, in [`ml/species-gate/test`](../ml/species-gate/test) | Yes, with the author and the license of each photo |

The count of photos for each license in `photos.csv`:

| License | `fit` | `test` | All |
| --- | --- | --- | --- |
| [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 336 | 10 | 346 |
| [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | 130 | 6 | 136 |
| [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | 118 | 2 | 120 |
| [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 107 | 4 | 111 |
| [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | 77 | 1 | 78 |
| [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 63 | 1 | 64 |
| Public domain | 52 | 2 | 54 |
| [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | 24 | 0 | 24 |
| [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) | 6 | 0 | 6 |
| [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | 3 | 0 | 3 |
| **All** | **916** | **26** | **942** |

On 29 December 2026, Commons gave the same license as `photos.csv` for 940 of the 942 photos, also for all the 26
photos in git. Commons does not have the other two photos now, `other-398.jpg` and `other-401.jpg`. The table counts
them with the license in `photos.csv` (CC BY-SA 4.0 and CC BY 2.0).

### Data that PawKind made

No data in this table comes from Kaggle or from a real person, shelter or animal.

| Data | Use in PawKind | Source | Author | License | In git | Can publish |
| --- | --- | --- | --- | --- | --- | --- |
| Synthetic log of the bot model, 6,000 sessions | Trains and tests the bot model (notebook 05) | [`bot_data.py`](../ml/notebooks/bot_data.py) makes it with a fixed seed | PawKind | License of the code | The code that makes it: yes. The log: no | Yes |
| Sample sessions of the bot model | Tests of the notebook code and the API | [`bot-sample-sessions.json`](../ml/tests/bot-sample-sessions.json), from the synthetic log | PawKind | License of the code | Yes | Yes |
| Demo data of the app: shelters, team persons, animals, campaigns and donations | The app shows it with the label "Demo" | [`demo_fixtures.json`](../services/api/app/seed/demo_fixtures.json) and the demo files in [`apps/web/lib`](../apps/web/lib). All of it is invented | PawKind | License of the code | Yes | Yes |
| List of the 16 states and federal territories of Malaysia | The place of a shelter, in the API and the web app | [`places.json`](../services/api/app/places.json) | PawKind | License of the code | Yes | Yes |
| Shelter texts of the translation tests | e2e tests | [`shelterTexts.json`](../tests/e2e/specs/b148t/shelterTexts.json) | PawKind | License of the code | Yes | Yes |

## Models

### Models that PawKind trained

The author of each model is PawKind. [ml/models/README.md](../ml/models/README.md) describes the files. In a manifest,
the text `"license": "Apache-2.0"` is the license of the original DINOv2 small model, not of the weights that PawKind
trained.

| Model | Use in PawKind | Source | License | In git | Can publish |
| --- | --- | --- | --- | --- | --- |
| Photo model, `photo-ridge-1.0.0` | Predicts a photo score. The adoption-wait model uses the score. The app does not use the model | [Notebook 03](../ml/notebooks/03-model.ipynb), from the Pawpularity data and DINOv2 small | No open license: the competition data trained it | [Manifest](../ml/models/manifest.json): yes. Weights: no | Manifest: yes. Weights: no, until the human owner confirms that the rules permit it |
| Two baselines of the photo model: the mean score, and a ridge on the photo metadata | The comparison with the photo model | [Notebook 02](../ml/notebooks/02-baselines.ipynb), from the Pawpularity data | License of the code, for the code only | Code: yes. The notebook saves no model file | Code and metrics: yes |
| Adoption-wait model, `adoption-ridge-1.0.0` | The label "Needs extra help" | [Notebook 04](../ml/notebooks/04-adoption.ipynb), from the Adoption Prediction data and the photo model | No open license: the competition data trained it | [Manifest](../ml/models/adoption-manifest.json): yes. Weights: no | Manifest: yes. Weights: no. The live demo can use a private copy |
| Cat or dog model, `species-logreg-1.0.0` | Suggests the type of animal for a photo | [Notebook 06](../ml/notebooks/06-species.ipynb), from the Adoption Prediction data and DINOv2 small | No open license: the competition data trained it | [Manifest](../ml/models/species-manifest.json): yes. Weights: no | Manifest: yes. Weights: no. The live demo can use a private copy |
| Gate of the cat or dog model, `species-gate-1.0.0` | Stops the suggestion of the type for a photo with no cat or dog. The shelter can still select the type | [Notebook 06](../ml/notebooks/06-species.ipynb), from the Commons photos and DINOv2 small. No Kaggle data trained it | License of the code. The file has only numbers and no photo | [Yes](../ml/models/species-gate-1.0.0.json) | Yes |
| Bot model, `bot-logreg-1.2.0` | Flags a visit that looks like a bot, for the moderator | [Notebook 05](../ml/notebooks/05-bots.ipynb), from the synthetic log | License of the code | Yes: the [model](../ml/models/bot-logreg-1.2.0.model.json) and the [manifest](../ml/models/bot-manifest.json), with a copy in [`services/api/app/bot`](../services/api/app/bot) | Yes |

### Models from other sources

DINOv2 small and its ONNX export have two different sources. PawKind uses the ONNX file, not the original file.

| Model | Use in PawKind | Source | Author | License | In git | Can publish |
| --- | --- | --- | --- | --- | --- | --- |
| DINOv2 small, the original model | The base of the ONNX export | [facebook/dinov2-small](https://huggingface.co/facebook/dinov2-small) | Meta AI (Oquab and others) | [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) | No | Yes, with the license |
| DINOv2 small, the ONNX export `onnx/model.onnx` at revision `8b1f705a` | Changes a photo into 384 numbers for the photo model, the cat or dog model and the gate | [onnx-community/dinov2-small](https://huggingface.co/onnx-community/dinov2-small/tree/8b1f705a3a7f6f062f6bdd21986c1583d3ef105d) | ONNX Community | [Not confirmed](#not-confirmed): the page gives no license | No. The notebooks download it and check its SHA-256 | Not confirmed. PawKind does not publish the file |
| Google Gemini, `gemini-3.8-flash` | The worker calls it for the campaign draft, the Share kit and the translations. It is optional | [Gemini API](https://ai.google.dev/gemini-api/docs) | Google | An external service, not an open model. The [Gemini API terms](https://ai.google.dev/gemini-api/terms) apply | No. Only the [client code](../services/workflows/workflows/drafts/gemini.py) is in git | Model: no. Google does not claim the ownership of the text that it makes |

`DRAFT_MODEL` can select a different Gemini model. No Kaggle data goes to Gemini.

### Models for the tests

| Model | Use in PawKind | Source | Author | License | In git | Can publish |
| --- | --- | --- | --- | --- | --- | --- |
| `tiny-dinov2.onnx` | API tests, in the place of DINOv2 small. It is not DINOv2 | [`make_test_onnx.py`](../services/api/tests/api/species/make_test_onnx.py) makes it | PawKind | License of the code | [Yes](../services/api/tests/api/species/tiny-dinov2.onnx) | Yes |
| `adoption-test.json` and its manifest | API and e2e tests of the label "Needs extra help". No data trained it | Written by hand, in [`b71t/model`](../tests/e2e/specs/b71t/model) | PawKind | License of the code | Yes | Yes |

## Assets

### Fonts

The app hosts the font files in [`apps/web/app/fonts`](../apps/web/app/fonts). The design snapshot has the same files in
[`docs/design/artifact/fonts`](design/artifact/fonts). They are the Latin and the extended Latin parts from
[Google Fonts](https://fonts.google.com/). All are in git, and PawKind can publish them with their license files.

| Font | Use in PawKind | Source | Author | License |
| --- | --- | --- | --- | --- |
| Inter | Text | [rsms/inter](https://github.com/rsms/inter) | The Inter Project Authors | [SIL OFL 1.1](../apps/web/app/fonts/inter-OFL.txt) |
| Outfit | Headings and the brand | [Outfitio/Outfit-Fonts](https://github.com/Outfitio/Outfit-Fonts) | The Outfit Project Authors | [SIL OFL 1.1](../apps/web/app/fonts/outfit-OFL.txt) |
| JetBrains Mono | Small labels | [JetBrains/JetBrainsMono](https://github.com/JetBrains/JetBrainsMono) | The JetBrains Mono Project Authors | [SIL OFL 1.1](../apps/web/app/fonts/jetbrainsmono-OFL.txt) |

### Photos of the app

These photos come from the design artifact of the human owner. [design.md](design.md), "Demo photos", tells how the app
uses them. The link of the artifact has a share key, so the source here is the
[snapshot in git](design/artifact/README.md).

| Photo | Use in PawKind | Source | Author | License | In git | Can publish |
| --- | --- | --- | --- | --- | --- | --- |
| Hero photo, [`hero.jpg`](../apps/web/public/photos/hero.jpg) | The top of Discover | [`docs/design/artifact/images`](design/artifact/images) | Made with AI. The tool is [not confirmed](#not-confirmed) | Not confirmed | Yes, two copies | Yes. The human owner confirmed that it is legal |
| Story photo, [`story.jpg`](../apps/web/public/photos/story.jpg) | The story of Milo on Discover | [`docs/design/artifact/images`](design/artifact/images) | Made with AI. The tool is not confirmed | Not confirmed | Yes, two copies | Yes. The human owner confirmed that it is legal |
| Four shelter photos, in [`photos/shelters`](../apps/web/public/photos/shelters) | The pages of the four demo shelters | PawKind cut them from the two photos above | The same as the two photos | The same as the two photos | Yes | Yes, the same as the two photos |

### Drawings and icons

All these items are in git.

| Item | Use in PawKind | Source | Author | License | Can publish |
| --- | --- | --- | --- | --- | --- |
| Dog and cat drawings, [`dog.svg`](../apps/web/public/demo/dog.svg) and [`cat.svg`](../apps/web/public/demo/cat.svg) | The pictures of the demo animals | PawKind drew them as code. See [design.md](design.md), "Demo drawings" | PawKind | License of the code | Yes |
| Map drawing, [`mapShapes.ts`](../apps/web/components/discover/mapShapes.ts) | The map of the shelters on Discover | The [design artifact](design/artifact/README.md). The app loads no map from a different service | Not confirmed | [Not confirmed](#not-confirmed): the origin of the outline is not known | Not confirmed. The app shows the map now |
| Paw of the brand, [`pawShapes.ts`](../apps/web/lib/pawShapes.ts), and the play and shield [icons](../apps/web/components/discover/icons.tsx) | The header, the QR code, the share pictures and Discover | The design artifact | The design artifact of the human owner | License of the code | Yes |
| Pencil icon in [`EditBar.tsx`](../apps/web/components/shelterPage/EditBar.tsx) | The edit bar of a shelter page | The design artifact of the shelter page, which is not in git. The shape is the same as [edit-3 of Feather Icons](https://github.com/feathericons/feather/blob/main/icons/edit-3.svg) | Cole Bemis | MIT. The text is [below](#license-of-the-pencil-icon) | Yes, with the license text |
| The [camera](../apps/web/components/shelterPage/PhotoInput.tsx) and [bin](../apps/web/components/shelterPage/PersonPhoto.tsx) icons | The buttons for a photo on a shelter page | The design artifact of the shelter page, which is not in git | The design artifact of the human owner | License of the code | Yes |
| [Label icons](../apps/web/components/labelIcons.tsx) and [status icons](../packages/design-system/src/components.tsx) | Small icons next to a text | Simple shapes in the code | PawKind | License of the code | Yes |
| Demo QR code, [`DemoQrCode.tsx`](../apps/web/components/DemoQrCode.tsx) | The simulated payment | The app makes it with the package [qr](https://github.com/paulmillr/qr), which has the license MIT or Apache-2.0 | PawKind | License of the code | Yes |

#### License of the pencil icon

```text
The MIT License (MIT)

Copyright (c) 2013-2023 Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Test photos

The app does not show these photos. The tests use them, or a person used them to test the photo tips. Each photo keeps its own license.

| Group | Use in PawKind | Source, author and license of each photo | In git | Can publish |
| --- | --- | --- | --- | --- |
| Eight photos of the photo tips | The manual test of the photo tips | The table in [photo-tips.md](photo-tips.md#the-test-photos): Commons and Flickr, CC BY and CC BY-SA | Small copies of photos 4, 5 and 7, in [`b122t/photos`](../tests/e2e/specs/b122t/photos/README.md). The other five: no | Yes, with the author and the license |
| Six photos of the cat or dog suggestion | e2e tests | [`b144t/photos`](../tests/e2e/specs/b144t/photos/README.md): Commons, CC BY, CC BY-SA and public domain | Yes | Yes, with the author and the license |
| Two edge photos | e2e tests | [`b173t/photos`](../tests/e2e/specs/b173t/photos/README.md): made from two photos of the row above, CC BY-SA 3.0 and CC BY 4.0 | Yes | Yes, with the authors and the licenses |
| Seven small files, `camera-mpf.jpg` and `photo.*` | e2e tests of the file types | [`b94t/files`](../tests/e2e/specs/b94t/files): simple colour pictures that PawKind made. License of the code | Yes | Yes |

### Files in docs/design

All these files are in git.

| Files | Use in PawKind | Source | Author | License | Can publish |
| --- | --- | --- | --- | --- | --- |
| [`discover-1280.png`, `discover-390.png`](design/artifact/README.md) | The reference of the picture tests | Pictures of the design snapshot. They show the hero photo, the story photo and the map | The design artifact of the human owner | The same as the photos, the fonts and the map in them | Not confirmed for these copies because they include the map outline |
| [`discover.html`](design/artifact/discover.html), [`Main.dc.html`](design/artifact/source/Main.dc.html) (the design snapshot, not pictures) | The source of the design of Discover | The design artifact on claude.ai. The link has a share key, so it is not in git | The design artifact of the human owner | License of the code, but not for the photos, the fonts and the map in them | Not confirmed for these copies because they include the map outline |
| [Six preview pictures](design/previews/README.md) | The three earlier looks | Pictures of the app with the demo drawings. They show the three fonts below | PawKind | License of the code | Yes |

The preview pictures show three fonts with the license SIL OFL 1.1. The font files are not in git.

| Font | Source | Author |
| --- | --- | --- |
| Nunito | [googlefonts/nunito](https://github.com/googlefonts/nunito), [license](https://github.com/google/fonts/blob/main/ofl/nunito/OFL.txt) | The Nunito Project Authors |
| Lora | [cyrealtype/Lora-Cyrillic](https://github.com/cyrealtype/Lora-Cyrillic), [license](https://github.com/google/fonts/blob/main/ofl/lora/OFL.txt) | The Lora Project Authors |
| Atkinson Hyperlegible | [Google Fonts](https://github.com/google/fonts/tree/main/ofl/atkinsonhyperlegible), [license](https://github.com/google/fonts/blob/main/ofl/atkinsonhyperlegible/OFL.txt) | Braille Institute of America, Inc. |

## Not confirmed

| Item | What we know | What is missing |
| --- | --- | --- |
| License of the code | The competition needs a license that OSI approves | The choice of the human owner |
| Hero photo and story photo, and the four shelter photos from them | They are AI-made. The human owner confirmed that PawKind can publish them | The name of the AI tool, and its terms |
| ONNX export of DINOv2 small | The original model has the license Apache-2.0. The page of the export names the original model | The page of the export gives no license. The manifests in `ml/models` give the license of the original model |
| `other-398.jpg` and `other-401.jpg` of the gate photos | `photos.csv` has the license that Commons gave at the time of the download. They are in the set `fit` of the gate. They are not in git | The source pages are gone, so the license is not confirmed now. Commons deleted the photos on 27 December 2026. The requests ([398](https://commons.wikimedia.org/wiki/Commons:Deletion_requests/File:Black_and_Blue_Zhu_Zhu_Pet_Hamster.jpg), [401](https://commons.wikimedia.org/wiki/Commons:Deletion_requests/File:Bop-bag_punching_target.JPG)) give the rule about [photos of toys](https://commons.wikimedia.org/wiki/Commons:TOYS) as the reason. Do not publish the photos |
| Outline of the map | It comes from the design artifact. It is in the app, in the design snapshot and in the two reference pictures | The origin of the shape (drawn for the artifact, or taken from map data), and thus its license |
| Weights of the photo model | The rules do not clearly tell if a trained model can be public ([competition.md](competition.md), section 9) | The answer of Kaggle or the human owner. The weights stay private |
