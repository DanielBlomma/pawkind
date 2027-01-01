# Results on the real competition data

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

## Notebook 04 (adoption-wait model)

Date of the run: 2026-12-20, at commit 41a0bb3, in a Docker container with Python 3.12.16 and the
locked dependencies. Notebook 04 ran with the README command and ended with exit 0. The data is
`train/train.csv` of the folder `petfinder-adoption-prediction`: 14993 animals from 5595 rescuers.
The split is by `RescuerID` with the seed 2024, and the group check passed: each rescuer is in one
set only.

| Set        | Animals | Rescuers |
| ---------- | ------: | -------: |
| train      |   10502 |     3998 |
| validation |    2243 |      872 |
| test       |    2248 |      725 |

The model uses only the species, the age in months, the story text, the number of photos and the
photo score of B-29. The photo score makes the model better on validation (QWK 0.2975 with it
against 0.2139 without it), so the model uses it. The photo scores of the 14652 first photos took
1467 s on 4 CPU cores. The validation set selected alpha 30.

Held-out test set (n = 2248), with bootstrap 95 % intervals (2000 samples of whole rescuers,
seed 2024):

| Model                  |   QWK | QWK 95 % interval | Accuracy | Accuracy 95 % interval |
| ---------------------- | ----: | ----------------- | -------: | ---------------------- |
| most frequent class    | 0.000 | 0.000 – 0.000     |    0.284 | 0.186 – 0.395          |
| species and age rule   | 0.171 | 0.099 – 0.234     |    0.354 | 0.322 – 0.396          |
| adoption model (ridge) | 0.375 | 0.296 – 0.453     |    0.358 | 0.318 – 0.411          |

Verdict of the notebook: the model is better than the best baseline (the species and age rule).
Its test QWK is 0.375 against 0.171, and the 95 % intervals of the two QWK values do not overlap.
A higher QWK is a better agreement on the ordered wait classes. It does not measure the order of
individual animals. The observed accuracy is almost the same: 0.358 for the model and 0.354 for
the species and age rule.

Errors on the test set (accuracy and mean absolute error in classes):

| Group        | Value        |    n | Model accuracy | Model MAE | Rule accuracy | Rule MAE |
| ------------ | ------------ | ---: | -------------: | --------: | ------------: | -------: |
| species      | cat          |  854 |          0.348 |     0.950 |         0.348 |    1.090 |
| species      | dog          | 1394 |          0.364 |     0.954 |         0.357 |    1.006 |
| age group    | 0-3 months   | 1259 |          0.312 |     0.974 |         0.313 |    0.904 |
| age group    | 4-12 months  |  647 |          0.400 |     0.935 |         0.385 |    1.244 |
| age group    | 1-3 years    |  231 |          0.472 |     0.887 |         0.506 |    1.043 |
| age group    | over 3 years |  111 |          0.387 |     0.946 |         0.315 |    1.351 |

Limits: for the youngest animals (0-3 months), the model has a larger MAE than the rule. The
group "over 3 years" has only 111 test animals, so its numbers are uncertain.

A high predicted wait is the predicted class 4 (no adoption after 100 days). On the test set, the
model gives it to 32.9 % of the animals; 46.8 % of these are truly class 4 (precision), and it
finds 54.1 % of the true class 4 animals (recall). PawKind uses it only for the label "Needs
extra help", never to hide or move down a campaign.

The model file `adoption-ridge-1.0.0.weights.json` has the SHA-256
`12b9611fc0fb3ec7271a63a86fb573739a74c93e331abe0cac387fb1348fc3e9`. It is not in git.
`ml/models/adoption-manifest.json` records the version, the hash, the features, the high-wait
class and the test metrics.

## Notebook 06 (cat or dog model)

Date of the run: 2026-12-23, at commit c44e301, in a Docker container with Python 3.12.16 and the
locked dependencies. Notebook 06 ran with the README command and ended with exit 0 after 1330 s on
4 CPU cores (most of the time is the embeddings of the photos). The data is the same as for
notebook 04: the first photo of the 14652 animals with a photo. Some animals have the same photo
(the same SHA-256). The notebook keeps one row for each photo, so 14578 rows from 5383 rescuers
remain (7881 dogs and 6697 cats). The split is by `RescuerID` with the seed 2024, and the group
check passed: each rescuer is in one set only.

| Set        | Animals | Rescuers |
| ---------- | ------: | -------: |
| train      |   10205 |     3728 |
| validation |    2187 |      843 |
| test       |    2186 |      812 |

The validation set selected alpha 316.2 (validation accuracy 0.9986), from 13 values from 0.01
to 10000.

Held-out test set (n = 2186), with a bootstrap 95 % interval (2000 samples of whole rescuers, seed
2024):

| Class |    n | Accuracy |
| ----- | ---: | -------: |
| dog   | 1277 |   0.9992 |
| cat   |  909 |   0.9967 |
| all   | 2186 |   0.9982 |

The test accuracy is 0.9982, with the 95 % interval 0.9958 to 0.9996. Thus the model meets the
goal of at least 0.95. The model gave 1 dog the class cat and 3 cats the class dog.

The model file `species-logreg-1.0.0.weights.json` has the SHA-256
`c5c2029c06a5e6e642a6bedb59a71a9f0e3a74e839997663a3f1631a0276e32e`. It is not in git.
`ml/models/species-manifest.json` records the version, the hash, the pretrained model, the split
and the test metrics.
