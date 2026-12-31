# Photos of the cat or dog gate (B-173)

Open-licensed photos from Wikimedia Commons. Only these photos fit, tune and test the gate of
notebook 06 (`ml/notebooks/06-species.ipynb`). No Kaggle photo fits or tunes the gate.

`photos.csv` is the list of all photos. Each row gives:

| Column        | Content                                                                  |
| ------------- | ------------------------------------------------------------------------ |
| `file`        | The file name                                                            |
| `set`         | `fit` (training and validation) or `test` (held out)                     |
| `label`       | `cat`, `dog` or `other` (not a cat and not a dog)                        |
| `category`    | The Commons category that gave the photo                                 |
| `title`       | The Commons file title                                                   |
| `source`      | The Commons page of the photo, with the author and the licence           |
| `url`         | The Commons copy that the notebook uses                                  |
| `sha256`      | The SHA-256 of that copy                                                 |
| `author`      | The author, as Commons gives it                                          |
| `licence`     | The licence: CC0, public domain, CC BY 2.0 to 4.0 or CC BY-SA 2.0 to 4.0 |
| `licence_url` | The text of the licence                                                  |

The held-out test photos are in `test/`. The fit photos are not in git: notebook 06 downloads
them to `ml/data/species-gate/` and checks the SHA-256 of each file.

`cat.jpg` and `dog.jpg` are a clear cat photo and a clear dog photo for the API and e2e tests.
`car-corolla.jpg`, `sofa.jpg`, `apple.jpg` and `bicycle.jpg` are the photos of the B-144 tests
(`tests/e2e/specs/b144t/photos/README.md`).

**Change:** each file is the Commons copy with a width of 500 px, as the Commons server makes it.
`sofa.jpg` is the original file (300 px). PawKind does not change the photos. Each photo keeps
its licence. A copy of a CC BY-SA photo is under the same licence as the original.

**How the photos were selected:** the Commons API gave up to 50 photos of each category. A photo
stayed only when it was a JPEG with an open licence, an author, no restriction and a short side
of at least 400 px. A person looked at each photo and removed the photos with a wrong or unclear
label (for example a dog in a photo of a sofa, a painted dog, or a cat that is too small to see).
The test set is one random photo (seed 2024) from each of 20 random "other" categories, and the
six named photos above.

**Removed photos:** on 2026-12-30, before the gate version 1.1.0, we removed four fit photos. Commons
deleted two of them, and two had an open deletion request. No new photos took their place. The list
and the reasons are in `ml/notebooks/results-species-gate.md`.
