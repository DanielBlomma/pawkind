# ML models

The photo coaching model of notebook 03 (`ml/notebooks/03-model.ipynb`).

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
