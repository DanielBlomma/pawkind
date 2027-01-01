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
`ml/notebooks/photo_model.py`. `load_model` compares the model file with `manifest.json` in the
same folder. In each of these cases it raises a `ModelFileError` and gives no weights:

- The manifest is missing, is not valid JSON, is not a JSON object, or has no `file`, `sha256` or
  `version` field.
- The name of the model file is not the `file` of the manifest.
- The model file is missing.
- The SHA-256 of the model file is not the `sha256` of the manifest.
- The weights have no version, or their version is not the `version` of the manifest.

Each error gives the path of the manifest or of the model file. Only the errors for a wrong file
name, a wrong SHA-256 and a different version also show the expected and the actual value. There
is no fallback: a caller with no error handler stops.

Notebook 04 needs a valid photo model file (a file that passes the checks above) to calculate the
photo scores, and also to use saved scores again. The cell checks the file before it reads the
saved scores, and it has no error handler. Thus the cell stops when it cannot read the manifest or
when `load_model` refuses the file. Run notebook 03 first.

The web app does not use the photo model for its photo tips. It shows the same fixed tips for each
photo (`apps/web/lib/photoTips.ts`).

## The adoption-wait model

| File                                    | In git | Content                                                      |
| --------------------------------------- | ------ | ------------------------------------------------------------ |
| `adoption-manifest.json`                | yes    | Version, SHA-256, features, high-wait class and metrics      |
| `adoption-ridge-<version>.weights.json` | no     | The words, the scaler, the ridge and the cut points, as JSON |

Notebook 04 writes both files to this folder (`ml/models`), with the same rules as the photo model.
When the API runs from the repo, this folder is also the default directory of the manifest and the
model file. The code in `services/api/app/adoption` reads the two files when the API starts. It uses
the model only when the SHA-256 and the `version` of the file agree with the manifest. Else it logs
one message and gives no campaign the label. The API gives the model the story in English. It gives
no photo score, thus the model uses the fixed value of its file.

A campaign can have an optional age, which the shelter writes as free text. The API reads whole
numbers of years, months and weeks, in English or Malay, for example "2 years" or "1 tahun 6 bulan"
(`services/api/app/adoption/age.py`). When the text is clear, the model uses this age in months. When
the age is empty, missing or unclear, for example "3" or "2-3 years", the model uses its mean age. An
age of more than 30 years is also unclear. The demo campaigns of the seed have no age.

The API has a copy of `ml/notebooks/adoption_predict.py`, because its image has no `ml` folder; an
API test keeps the two files the same. For the same reason, the image has no manifest and no model
file of this model. A deploy gives the paths of the two files to the API with these settings:

| Setting                  | Default                                                                           |
| ------------------------ | --------------------------------------------------------------------------------- |
| `ADOPTION_MANIFEST_PATH` | from the repo: `adoption-manifest.json` in `ml/models`; in the API image: no file |
| `ADOPTION_MODEL_PATH`    | the `file` of the manifest, in the folder of the manifest                         |

Each setting is the path of a file, not of a folder. An empty value has the same result as no value.

- With only `ADOPTION_MANIFEST_PATH`, the API reads the manifest at that path. It reads the model
  file that this manifest names, from the folder that contains this manifest.
- With only `ADOPTION_MODEL_PATH`, the API reads the default manifest first, and then the model file
  at that path. In the API image, this setting alone gives no model, because the image has no default
  manifest. Set both settings for the API image.
- With both settings, the API reads each file at its own path.

On staging, the deploy sets both settings to the files of the private bucket
`gs://PROJECT_ID-models/adoption/SHA256/` (`docs/deploy.md`, step 12). When a file is missing or a
check fails, the deploy sets neither, and the API has no model. The model file is not in git or in
the images.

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

The API suggests cat or dog for a photo with this model (`services/api/app/species`). It needs two
files that are not in git and not in the API image: the weights file of the manifest and the
pretrained DINOv2 small ONNX file (`pretrained` in the manifest; notebook 06 downloads it to
`ml/data/pretrained/dinov2-small.onnx`). It also needs the gate file (`gate.file` in the manifest,
in git, see below), next to the manifest. When the API starts, it reads the manifest, checks the
SHA-256 of the weights file against `sha256`, of the ONNX file against `pretrained.sha256` and of
the gate file against `gate.sha256`. It checks the `version` of the weights file, and the values,
the `version` and the `threshold` of the gate file. It uses the model only when all agree. Else it
logs one message and suggests no type. A photo that the API cannot read also gives no suggestion.
The API reads one photo at a time, to limit its memory. A photo that comes at the same time, or a
photo above 4 million pixels, gets no suggestion, and the shelter selects the type. The form sends a
copy of 640 px.
The API has a copy of `ml/notebooks/species_predict.py` (the resize, the crop, the normalization,
the embedding and `cat_probability`); an API test keeps the two files the same.

A deploy gives the files to the API with these settings:

| Setting                   | Default                                          |
| ------------------------- | ------------------------------------------------ |
| `SPECIES_MANIFEST_PATH`   | `species-manifest.json` in this folder           |
| `SPECIES_MANIFEST_SHA256` | none: the API does not check the manifest file   |
| `SPECIES_MODEL_PATH`      | the `file` of the manifest, next to the manifest |
| `SPECIES_ONNX_PATH`       | `dinov2-small.onnx`, next to the manifest        |

With `SPECIES_MANIFEST_SHA256`, the API uses the model only when the manifest file has this SHA-256.
On a developer computer, copy the
weights file into this folder, and set `SPECIES_ONNX_PATH` to the absolute path of
`ml/data/pretrained/dinov2-small.onnx`.
The gate file has no setting: the API reads it from the folder of the manifest.

### The upload to the private bucket (B-166)

`infra/upload-species-model.sh` uploads the manifest, the gate file, the weights file and the ONNX
file to the private bucket, in `gs://PROJECT_ID-models/species/SHA256/`. `SHA256` is the SHA-256 of
the committed `species-manifest.json`. The script checks the SHA-256 of each file against the
manifest before the upload, and again on the files in the bucket after the upload. Before and after
the upload, a request with no login must get 401 or 403. When a check fails, the script stops.
The commands are in `docs/deploy.md`, step 12f.

### The staging deploy (B-166)

Each deploy runs `infra/species-model.sh`. It looks for the four files in the folder of the committed
manifest in the private bucket, and checks that a request with no login gets 401 or 403. Then it gives
the API the four settings: the paths on the read-only mount `/models`, and the SHA-256 of the committed
manifest. Thus the API uses only the files that agree with the committed manifest. When a check of
the script fails, the deploy continues and the API gets no species settings. With a wrong or missing
file, the API starts and suggests no type. The checks are in `docs/deploy.md`, step 12g.

### The gate: a cat or a dog, or not (B-173)

| File                          | In git | Content                                                          |
| ----------------------------- | ------ | ---------------------------------------------------------------- |
| `species-gate-<version>.json` | yes    | The scaler, the logistic regression and the `threshold`, as JSON |

The species model knows only cat and dog, so a photo of a car or a sofa can get "dog". The gate
gives the probability that a photo shows a cat or a dog at all, from the same DINOv2 small
embedding. A photo passes the gate when this probability is at least `threshold`
(`cat_or_dog` in `ml/notebooks/species_predict.py`). A suggestion needs the gate to pass and a
species confidence of at least 0.90 (`MIN_CONFIDENCE` of the API). The gate file is in git,
because only open-licensed Wikimedia Commons photos fit and tune it
(`ml/species-gate/photos.csv`). No Kaggle data fits or tunes it.

Notebook 06 writes the gate file. The key `gate` of `species-manifest.json` gives its `file`,
`sha256`, `version`, `threshold` and `alpha`, the count of photos in each set, and the results:
`held_out_other` (the held-out photos that are not cats or dogs, and how many got a suggestion),
`held_out_cat_dog`, and `kaggle_test` (the effect on the Kaggle test photos of notebook 06).
A reader must check the SHA-256 of the gate file against `gate.sha256` before it uses the file.
The API does this (B-173): a photo that does not pass the gate gets no suggestion.
The method and the results are in `ml/notebooks/results-species-gate.md`.
