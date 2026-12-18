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
