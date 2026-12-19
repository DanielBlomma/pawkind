# Results on the real Pawpularity data

Date of the run: 2026-12-18. Both notebooks ran with the README command, in a new Docker
container (Python 3.12.12, the locked dependencies of `ml/uv.lock`) on a new clone of the
repository. Each notebook ended with exit 0. This note contains only counts and metrics.

## Notebook 01 (exploration)

| Fact                                     | Value |
| ---------------------------------------- | ----: |
| Rows of `train.csv`                      |  9912 |
| Train photos (all readable)              |  9912 |
| Exact-duplicate groups (same SHA-256)    |     0 |
| Near-duplicate groups (dHash, 6 or less) |    29 |
| Photos in near-duplicate groups          |    58 |
| Size of the largest group                |     2 |

A second run downloaded nothing and wrote the same `duplicate_groups.csv` (the same SHA-256).
The file has one row for each row of `train.csv`.

Photo pairs at each dHash distance:

| Distance |   0 |   1 |   2 |   3 |   4 |   5 |   6 |   7 |   8 |   9 |  10 |  11 |  12 |
| -------- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| Pairs    |  16 |   7 |   3 |   0 |   1 |   2 |   0 |   2 |   9 |  21 |  64 | 165 | 461 |

The 16 pairs at distance 0 are copies with a different file (for example a new compression).
Thus they have no exact duplicate, but they are near duplicates.

## The threshold: 6 bits, confirmed

We keep the threshold of 6 bits. The reasons:

- From 0 to 7 bits, each distance has 16 pairs or fewer. From 8 bits, the count grows by about
  2.5 times for each bit (9, 21, 64, 165, 461). This is the start of the pairs of unrelated
  photos.
- We looked at the pairs on the screen (not in the repository). We took the pairs in the order
  that `close_pairs` gives them, not a random sample. The table below gives the inspected pairs
  and the copies at each distance.
- Above 6 bits, copies are rare in the inspected pairs. There are 96 pairs at 7 to 10 bits. We
  inspected 56 of them, and only 2 of these 56 are copies (one at 8 bits and one at 9 bits). A
  threshold of 9 bits adds 32 pairs to find these 2 copies.

| Bits                     |  0 |  1 |  2 |  4 |  5 |  7 |  8 |  9 |      10 |
| ------------------------ | -: | -: | -: | -: | -: | -: | -: | -: | ------: |
| Pairs in the run         | 16 |  7 |  3 |  1 |  2 |  2 |  9 | 21 |      64 |
| Inspected pairs          | 12 |  7 |  3 |  1 |  2 |  2 |  9 | 21 |      24 |
| Which pairs              | 1–12 | all | all | all | all | all | all | all | 13–36 |
| Copies in the inspected  | 12 |  7 |  3 |  0 |  1 |  0 |  1 |  1 |       0 |

Distances 3 and 6 have no pairs.

## Notebook 02 (baselines)

The group check passed: each near-duplicate group is in one set only. The seed is 2024.

| Model                 | Set        |    n |   RMSE |    MAE |
| --------------------- | ---------- | ---: | -----: | -----: |
| mean score            | train      | 6939 | 20.607 | 15.434 |
| mean score            | validation | 1487 | 20.035 | 15.287 |
| mean score            | test       | 1486 | 21.059 | 15.653 |
| metadata only (ridge) | train      | 6939 | 20.573 | 15.406 |
| metadata only (ridge) | validation | 1487 | 20.074 | 15.294 |
| metadata only (ridge) | test       | 1486 | 21.062 | 15.633 |

The metadata model is not better than the mean score on the validation set (RMSE 0.039
higher) or on the test set (RMSE 0.003 higher). Thus the 12 flags carry almost no signal about
the score. The later photo model must get its signal from the photo.

## Notebook 03 (photo model)

Date of the run: 2026-12-19, at commit c84f10d, in the same Docker setup as above. Notebook 03
and then notebook 02 ran with the README command. Each ended with exit 0. The split is the same
as notebook 02: 6939 train, 1487 validation and 1486 test photos, and the group check passed.

The photo model is a ridge regression on frozen DINOv2 small embeddings (`facebook/dinov2-small`,
Apache-2.0). The embeddings of the 9912 photos took 834 s on 4 CPU cores. The validation set
selected alpha 1000 (validation RMSE 17.286).

Held-out test set (n = 1486), with bootstrap 95 % intervals (2000 samples, seed 2024):

| Model                        |   RMSE | RMSE 95 % interval |    MAE | MAE 95 % interval |
| ---------------------------- | -----: | ------------------ | -----: | ----------------- |
| mean score                   | 21.059 | 20.082 – 21.976    | 15.653 | 14.955 – 16.322   |
| metadata only (ridge)        | 21.062 | 20.074 – 21.971    | 15.633 | 14.929 – 16.304   |
| photo model (DINOv2 + ridge) | 17.873 | 16.973 – 18.707    | 13.006 | 12.405 – 13.606   |

The baseline numbers are the same as in the notebook 02 run of the same container.

Verdict of the notebook: the photo model is better than the best baseline (mean score). Its test
RMSE is 3.186 lower, and the 95 % intervals of the two RMSE values do not overlap.

Limits: the model pulls each prediction toward the middle. The mean error is -39.88 for test
photos with a true score above 80 (96 photos), and +21.07 for a true score of 20 or less (211
photos). The largest errors include collages and screenshots. Small subgroups give uncertain
numbers. For example, `Action` = 1 has only 12 test photos, and there the photo model (RMSE
14.598) is worse than the mean score (11.972).

The model file `photo-ridge-1.0.0.weights.json` has the SHA-256
`ef4a394710635955f13cb8604083ef7af82b8daeaeca3790071645bb4df698ab`. It is not in git.
`ml/models/manifest.json` records the version, the hash, the pretrained model and the metrics.
