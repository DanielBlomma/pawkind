# ML models

The photo coaching model of notebook 03 (`ml/notebooks/03-model.ipynb`), the adoption-wait
model of notebook 04 (`ml/notebooks/04-adoption.ipynb`), the bot model of notebook 05
(`ml/notebooks/05-bots.ipynb`) and the cat or dog model of notebook 06
(`ml/notebooks/06-species.ipynb`).

| File                                 | In git | Content                                                 |
| ------------------------------------ | ------ | ------------------------------------------------------- |
| `manifest.json`                      | yes    | Version, SHA-256, pretrained model, license and metrics |
| `photo-ridge-<version>.weights.json` | no     | The scaler and the ridge coefficients, as JSON          |

The notebook writes both files. The model file is in `.gitignore`, because it is trained on the
competition data. Do not publish it until Daniel confirms that it is allowed
(`docs/competition.md`, section 9). To get the file, run notebook 03 (see
`ml/notebooks/README.md`). The SHA-256 in the manifest identifies the file of the run that
gave the metrics. The `verdict` in the manifest tells if the photo model is better than the best
baseline.

Load the photo model only with `load_model` (or `predict_from_file`) of
`ml/notebooks/photo_model.py`. It refuses the file with a `ModelFileError` when the file is
missing, or when its name, SHA-256 or version does not agree with `manifest.json`. The error
names the file and the expected and actual values. The caller then uses the fallback advice.

## The adoption-wait model

| File                                    | In git | Content                                                      |
| --------------------------------------- | ------ | ------------------------------------------------------------ |
| `adoption-manifest.json`                | yes    | Version, SHA-256, features, high-wait class and metrics      |
| `adoption-ridge-<version>.weights.json` | no     | The words, the scaler, the ridge and the cut points, as JSON |

Notebook 04 writes both files, with the same rules as the photo model. When the API starts, it
reads both files from this folder (`services/api/app/adoption`). It uses the model only when the
SHA-256 and the `version` of the file agree with the manifest. Else it logs one message and gives
no campaign the label. PawKind has no age of an animal, thus the API uses the mean age of the
model, and the story in English. The API has a copy of `ml/notebooks/adoption_predict.py`,
because its image has no `ml` folder; an API test keeps the two files the same. The API image has
no model file. A deploy can give the file at another path with the setting
`ADOPTION_MODEL_PATH`, and the manifest with `ADOPTION_MANIFEST_PATH` (default: the manifest in
this folder). On staging, the deploy gives the API the files of the private bucket
`gs://PROJECT_ID-models/adoption/SHA256/` (`docs/deploy.md`, step 12). The model file is not in
git or in the images.

A high predicted wait is the class in `high_wait` (4, no adoption after 100 days). PawKind uses it
only for the label "Needs extra help". The model never hides a campaign and never moves a campaign
down.

## The bot model

| File                              | In git | Content                                                       |
| --------------------------------- | ------ | ------------------------------------------------------------- |
| `bot-manifest.json`               | yes    | Version, SHA-256, threshold, features, rules and test metrics |
| `bot-logreg-<version>.model.json` | yes    | The features, the scaler, the coefficients and the threshold  |

Notebook 05 writes both files. The model file is in git, because all its training data is
synthetic. A reader of the model file must check that its SHA-256 is the `sha256` value of the
manifest before it uses the file (`load_model` in `ml/notebooks/bot_predict.py`). The model only
flags a session for the moderator. It never blocks, deletes or changes a donation.

## The cat or dog model

| File                                    | In git | Content                                                    |
| --------------------------------------- | ------ | ---------------------------------------------------------- |
| `species-manifest.json`                 | yes    | Version, SHA-256, pretrained model, split and test metrics |
| `species-logreg-<version>.weights.json` | no     | The scaler and the logistic regression, as JSON            |

Notebook 06 writes both files, with the same rules as the adoption model: the model file is in
`.gitignore`, because it is trained on the competition data (`ml/notebooks/README.md`, "The
adoption data"). The model gives the probability of cat from the DINOv2 small embedding of a
photo (`cat_probability` in `ml/notebooks/species_model.py`). The SHA-256 in the manifest
identifies the file of the run that gave the metrics. `meets_goal` in the manifest tells if the
test accuracy is at least `goal_accuracy` (0.95).
