# ML models

The photo coaching model of notebook 03 (`ml/notebooks/03-model.ipynb`) and the bot model of
notebook 05 (`ml/notebooks/05-bots.ipynb`).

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

## The bot model

| File                              | In git | Content                                                       |
| --------------------------------- | ------ | ------------------------------------------------------------- |
| `bot-manifest.json`               | yes    | Version, SHA-256, threshold, features, rules and test metrics |
| `bot-logreg-<version>.model.json` | yes    | The features, the scaler, the coefficients and the threshold  |

Notebook 05 writes both files. The model file is in git, because all its training data is
synthetic. A reader of the model file must check that its SHA-256 is the `sha256` value of the
manifest before it uses the file (`load_model` in `ml/notebooks/bot_predict.py`). The model only
flags a session for the moderator. It never blocks, deletes or changes a donation.
