# ML models

The photo coaching model of notebook 03 (`ml/notebooks/03-model.ipynb`) and the adoption-wait
model of notebook 04 (`ml/notebooks/04-adoption.ipynb`).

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

## The adoption-wait model

| File                                    | In git | Content                                                      |
| --------------------------------------- | ------ | ------------------------------------------------------------ |
| `adoption-manifest.json`                | yes    | Version, SHA-256, features, high-wait class and metrics      |
| `adoption-ridge-<version>.weights.json` | no     | The words, the scaler, the ridge and the cut points, as JSON |

Notebook 04 writes both files, with the same rules as the photo model. The app reads the model
file with `ml/notebooks/adoption_predict.py` (`load_model`), which refuses a file when its SHA-256
is not the `sha256` of the manifest. A high predicted wait is the class in `high_wait`
(4, no adoption after 100 days). PawKind uses it only for the label "Needs extra help". The model
never hides a campaign and never moves a campaign down.
