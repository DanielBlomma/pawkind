# ML notebooks

Notebooks for the photo coaching model (01 to 03), the adoption-wait model (04), the bot
model (05) and the cat or dog model (06).

| Notebook               | Content                                            |
| ---------------------- | -------------------------------------------------- |
| `01-exploration.ipynb` | Downloads, loads and explores the Pawpularity data |
| `02-baselines.ipynb`   | Group split and the two baselines (RMSE and MAE)   |
| `03-model.ipynb`       | Photo model against the baselines, with a verdict  |
| `04-adoption.ipynb`    | Adoption-wait model against two baselines          |
| `05-bots.ipynb`        | Bot model on a synthetic event log, against rules  |
| `06-species.ipynb`     | Cat or dog model from the animal photo             |

`01-exploration.ipynb` shows the score distribution, the missing values, the 12 photo flags,
the photo properties, possible proxy bias and duplicate photos. It records the data source,
the license and the dependency versions, and ends with a summary for the model choice. The
helpers are in `exploration.py` and `kaggle_data.py`, with tests in `ml/tests/`.

The results of the notebooks on the real data are in
[`results-real-data.md`](results-real-data.md).

`02-baselines.ipynb` splits the data into training, validation and held-out test sets with a
fixed seed. All near-duplicate photos of a group go to one set, and a check stops the run when a
group is in two sets. It gives the RMSE and the MAE of a mean-score baseline and a
metadata-only baseline, with the sample sizes. It writes `ml/data/split.csv` (`Id`, `group_id`,
`split`) for the later photo model. The split and the metrics are in `baselines.py`.

`03-model.ipynb` makes the same split as notebook 02 (seed 2024). It makes frozen embeddings
with the pretrained DINOv2 small model (`facebook/dinov2-small`, Apache-2.0, ONNX export at a
pinned revision and SHA-256) and fits a ridge regression on them. The validation set selects the
ridge alpha. The notebook gives the test RMSE and MAE of the photo model and of the two
baselines, each with a bootstrap 95 % interval, the photos with the largest and the smallest
errors, the errors for each of the 12 metadata flags and a verdict. The photo model is better
only when its test RMSE is lower than the test RMSE of the best baseline. The notebook writes
the model file `ml/models/photo-ridge-<version>.weights.json` (not in git) and
`ml/models/manifest.json` (in git). The helpers are in `photo_model.py`. The first run downloads
the ONNX file (about 89 MB) to `ml/data/pretrained/`.

`04-adoption.ipynb` trains the adoption-wait model on the PetFinder.my Adoption Prediction data
(folder `petfinder-adoption-prediction` of the same competition archive). It uses only facts
that PawKind has with no new form field: the species, the age, the story text and the number of
photos. It adds the photo score of notebook 03 only when the score makes the model better on the
validation set, so run notebook 03 first. All animals of one rescuer (`RescuerID`) go to one set,
with the seed 2024. The model is a ridge regression on the TF-IDF of the story and the scaled
numbers, with cut points that turn its score into an `AdoptionSpeed` class. The notebook gives the
quadratic weighted kappa and the accuracy of the model and of two baselines (the most frequent
class and a species and age rule) on the held-out test set, each with a bootstrap 95 % interval
over whole rescuers. It shows the errors by species and by age group and a verdict. A high
predicted wait is the class 4 (no adoption after 100 days). The notebook writes the model file
`ml/models/adoption-ridge-<version>.weights.json` (not in git) and
`ml/models/adoption-manifest.json` (in git). The helpers are in `adoption_model.py`. The
prediction from the model file is in `adoption_predict.py`, with only the Python standard library,
because the API uses it. The first run downloads the archive again when the adoption files are not
in `ml/data/`, and the photo scores of about 14,600 photos take about 20 minutes. When `GCP_UPLOAD_KEY` is
set, the last cell uploads the model file and the manifest to the private bucket with
`infra/upload-adoption-model.sh` (`docs/deploy.md`, step 12d); the run then needs `gcloud` and
`curl` on `PATH`. The image of `ml/Dockerfile` has them, and its first lines give the commands.
The first cell stops the run before the training when the key is not the JSON key or a tool is
missing. Without the key, the last cell says that the upload is skipped.

`05-bots.ipynb` makes a synthetic event log of human sessions and bot sessions (donations,
clicks and shares) with a fixed seed (2024). It tells how the generator makes each session type.
It uses no public bot-traffic dataset and no Kaggle data, so it needs no token and no download.
It computes the features of each session from `FEATURES` in `bot_predict.py`, the one place that
defines them. A later API task must compute the same values, so `bot_predict.py` imports only the
Python standard library. The notebook splits the sessions into training, validation and held-out
test sets, fits a logistic regression on the training set, and selects the flag threshold on the
validation set (at most 1 % of the human sessions get a flag). It gives the precision, the
recall and the false positive rate of the model and of a fixed rule baseline on the test set,
each with a bootstrap 95 % interval, and the limits of synthetic data. It writes the model file
`ml/models/bot-logreg-<version>.model.json` and `ml/models/bot-manifest.json`. Both files are in
git, because all the training data is synthetic. The model only flags a session for the
moderator. It never blocks, deletes or changes a donation. The helpers are in `bot_data.py`,
`bot_predict.py` and `bot_model.py`. The notebook runs in approximately one minute.

`06-species.ipynb` trains a small model that tells cat or dog from the photo of an animal (B-99,
part 1). A later item uses it to suggest the species in the new campaign form. It uses the same
adoption data and the same files as notebook 04: the first photo of each animal with a photo, and
the `Type` column as the label (1 = dog, 2 = cat). When animals have the same photo (the same
SHA-256), it keeps only the row with the smallest `PetID`, so a photo cannot be in two sets. It
makes the embeddings with the same frozen DINOv2 small model as notebook 03 and fits a logistic
regression on them. All animals of one rescuer (`RescuerID`) go to one set (70 % training, 15 %
validation, 15 % held-out test), with the seed 2024. The validation set selects the L2 penalty
(`alpha`). The notebook gives the test accuracy with a bootstrap 95 % interval over whole rescuers,
the accuracy for cats and for dogs and the confusion counts. The goal is a test accuracy of at least
95 %. The notebook writes the model file `ml/models/species-logreg-<version>.weights.json` (not in
git) and `ml/models/species-manifest.json` (in git). The helpers are in `species_model.py`. The
embeddings go to a cache file `ml/data/species-embeddings-*.npz`, so a second run takes less than
one minute. The first run takes about 20 minutes on a CPU.

Notebook 06 also fits the gate (B-173): a second logistic regression that tells if a photo shows a
cat or a dog at all, because the species model gives "dog" for some photos of a car or a sofa.
Only open-licensed Wikimedia Commons photos fit and tune the gate (`ml/species-gate/photos.csv`);
the notebook downloads the fit photos to `ml/data/species-gate/`, with a pause between two
downloads. It writes `ml/models/species-gate-<version>.json` (in git) and adds the key `gate` to
the manifest. The helpers are in `species_gate.py`. The method and the results are in
`results-species-gate.md`.

## The data and its rules

The notebooks use the Pawpularity data from the Fur Good competition on Kaggle
(`petfinder-ai-fur-good`, folder `petfinder-pawpularity-score`). The data is "Subject to
Competition Rules" (`docs/competition.md`, section 9):

- Use the data only for the competition. No commercial use.
- Never commit the data (photos, `train.csv`, `test.csv`). The repository is public.
- Do not show the photos in the public demo, and do not publish trained model weights,
  until Daniel confirms that it is allowed.

### The adoption data (notebooks 04 and 06)

We checked the rules of the PetFinder.my Adoption Prediction data again for B-99 on
2026-12-23, in the same way as for B-86 (`docs/competition.md`, section 10). We read the official
[Fur Good rules](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules) and
[Fur Good data](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) pages in a
headless browser. The result:

- PawKind downloads the data as the starter data of Fur Good (folder `petfinder-adoption-prediction`
  of the competition archive). Thus the Fur Good rules apply. The license is "Subject to Competition
  Rules".
- Fur Good rules, section B.4.a: "You may access and use the Competition Data for non-commercial
  purposes only, including participation in the Competition". The cat or dog model is a part of the
  PawKind submission, and PawKind is non-commercial (no real money). Thus the rules permit the
  model.
- Section B.4.b: do not "transmit, duplicate, publish, redistribute" the data to a party that does
  not participate. Thus the data, the embedding cache and the model file are never in git, in an
  image or in a public bucket. Only the manifest, with the metrics, is in git.
- A later item that uses the model file in the live demo keeps the file private, with the same rules
  as the adoption model file (`docs/competition.md`, section 10).
- No notebook cell shows a photo, a story, a name or an Id of an animal or a rescuer.

### The download

Kaggle allows only about 200 requests in a short time, so the notebook downloads the full
archive of the competition (about 3.1 GB) in one request. It keeps only `train.csv` and the
train photos (about 1 GB) in `ml/data/`, and then deletes the archive. Thus the first run needs
about 4.2 GB of free disk space for a short time. `.gitignore` keeps `ml/data/`, the executed
notebooks in `ml/notebooks/output/` and Kaggle token files out of git. When `train.csv` and all
the photos are already in `ml/data/`, the notebook downloads nothing.

## Before the first run

1. Install [uv](https://docs.astral.sh/uv/). uv installs Python 3.12 and the locked
   dependencies from `ml/uv.lock`.
2. Accept the rules at <https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules>
   with your Kaggle account.
3. Create an API token at <https://www.kaggle.com/settings/api>.
4. Set the token in the environment variable `KAGGLE_API_TOKEN`. Do not write the token
   in a file in the repository.

## Run the notebook

Run this command from the repository root. It runs the notebook from start to end:

```sh
uv run --locked --project ml jupyter nbconvert --to notebook --execute ml/notebooks/01-exploration.ipynb --output-dir ml/notebooks/output
```

For the baselines, the photo model, the adoption-wait model, the bot model and the cat or dog
model, use the same command with `02-baselines.ipynb`, `03-model.ipynb`, `04-adoption.ipynb`,
`05-bots.ipynb` and `06-species.ipynb`.

The executed notebook with its output is `ml/notebooks/output/01-exploration.ipynb`.
The committed notebook has no output, because the output can show rows of the data.

The run also writes `ml/data/duplicate_groups.csv` with the columns `Id` and `group_id`.
Photos that are exact or near duplicates have the same `group_id`. Use it as the group of
the later train and validation split. Each run makes the file again, so it is not in git.

When the notebook stops with a `KaggleDataError`, the message tells you what to do:

- `KAGGLE_API_TOKEN is not set`: set the variable (step 4).
- `Kaggle did not accept the token`: the token is wrong or expired. Create a new token.
- `Kaggle refused the download (HTTP 403)`: accept the competition rules (step 2) with the
  account of the token.
- `Kaggle refused the download (HTTP 429)`: Kaggle got too many requests. Wait 10 minutes and
  run the notebook again.
