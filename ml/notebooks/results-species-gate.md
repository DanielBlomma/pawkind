# Results of the cat or dog gate (B-173)

Run of `ml/notebooks/06-species.ipynb` on 2026-12-24 at commit 23d74f83, in Docker
(`python:3.12-slim`, 4 CPU threads), with the locked dependencies of `ml/uv.lock`. The first run
(commit 0375a6ea) computed the embeddings and took 26 minutes; the run at 23d74f83 used the
embedding cache and gave the same gate file and the same manifest, byte for byte. The species
model file of the run has the same SHA-256 as before (`c5c2029c…`), so the species model did not
change.

## The problem

The species model of B-141 knows only two classes, cat and dog. It cannot say "not an animal". In
the plan-b144 tests, a car photo got "dog" 0.94 and a sofa photo "dog" 0.96. Both are above the
API limit `MIN_CONFIDENCE` 0.90, so the form selected "Dog". A higher limit is not a fix, because
it also removes real cats.

## The method

The gate is a second logistic regression on the same frozen DINOv2 small CLS embedding (384
numbers). It gives the probability that a photo shows a cat or a dog at all. There is no new
model, no new download of a model and no new dependency.

- **Rule of the API:** a photo gets a suggestion only when the gate probability is at least the
  threshold **and** the species confidence is at least 0.90. The model only suggests; the shelter
  can always select or change the type (B-99).
- **Data:** only open-licensed photos of Wikimedia Commons (CC0, public domain, CC BY 2.0 to 4.0,
  CC BY-SA 2.0 to 4.0). No Kaggle photo fits or tunes the gate.
- **Labels:** 1 = cat or dog, 0 = other. A person looked at each photo and removed the photos with
  a wrong or unclear label (`ml/species-gate/README.md`).
- **Split:** the fit photos split into 75 % training and 25 % validation, with the seed 2024 and
  stratified by label (cat, dog, other). The held-out test photos are not in the fit set (not the
  same Commons title and not the same SHA-256).
- **Fit:** a scaler and a logistic regression with an L2 penalty on the training part. The
  validation part selects alpha (the highest validation accuracy; a tie takes the largest alpha)
  and the threshold.
- **Threshold rule:** the smallest value of 0.5, 0.6, 0.7, 0.8, 0.9, 0.95 and 0.99 that lets no
  validation "other" photo pass. With no such value, the run stops.

| Photos     | Cat | Dog | Other | All |
| ---------- | --- | --- | ----- | --- |
| Training   | 105 | 93  | 489   | 687 |
| Validation | 35  | 31  | 163   | 229 |
| Held out   | 1   | 1   | 24    | 26  |

## The threshold

Selected alpha: 1. Validation accuracy at 0.5: 0.9913.

| Threshold | Validation "other" photos that pass (of 163) | Validation cat or dog photos that pass (of 66) |
| --------- | -------------------------------------------- | ---------------------------------------------- |
| 0.5       | 1                                            | 0.9848                                         |
| 0.6       | 1                                            | 0.9697                                         |
| 0.7       | 1                                            | 0.9545                                         |
| **0.8**   | **0**                                        | **0.9394**                                     |
| 0.9       | 0                                            | 0.9242                                         |
| 0.95      | 0                                            | 0.9091                                         |
| 0.99      | 0                                            | 0.8030                                         |

**The limit of the gate is 0.8.** The one validation "other" photo above 0.7 is a small black goat
in front of a wall (gate 0.77). The gate file is `ml/models/species-gate-1.0.0.json` (SHA-256
`9a96db2a0cb55a9a47c9f89da8058fa33f27cc3314c11d9b12cde5dc39513697`). The key `gate` of
`ml/models/species-manifest.json` gives the same values.

## Results on the held-out photos

**0 of the 24 held-out photos that are not cats or dogs got a suggestion** (the maximum is 1).
None of them passed the gate: the highest gate probability is 0.0153. Without the gate, 10 of them
had a species confidence of at least 0.90 and got "cat" or "dog" (also the car and the sofa). The
cat photo and the dog photo got the correct type with a suggestion.

| File | Label | Gate | Species confidence | Suggestion | Commons title | Author | Licence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `car-corolla.jpg` | other | 0.0055 | 0.9293 | no | [2019 Toyota Corolla Icon Tech VVT-i Hybrid 1.8.jpg](https://commons.wikimedia.org/wiki/File:2019_Toyota_Corolla_Icon_Tech_VVT-i_Hybrid_1.8.jpg) | Vauxford | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `sofa.jpg` | other | 0.0000 | 0.9583 | no | [Sofa.jpg](https://commons.wikimedia.org/wiki/File:Sofa.jpg) | Marco Hertwig | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `apple.jpg` | other | 0.0117 | 0.8383 | no | [Red Apple.jpg](https://commons.wikimedia.org/wiki/File:Red_Apple.jpg) | Abhijit Tembhekar from Mumbai, India | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `bicycle.jpg` | other | 0.0001 | 0.5440 | no | [Bicycle in Amsterdam.jpg](https://commons.wikimedia.org/wiki/File:Bicycle_in_Amsterdam.jpg) | Javier Vieras | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `test-other-001.jpg` | other | 0.0007 | 0.8681 | no | [Déménagement d'un sofa par la fenêtre, à Lannion.jpg](https://commons.wikimedia.org/wiki/File:D%C3%A9m%C3%A9nagement_d%27un_sofa_par_la_fen%C3%AAtre,_%C3%A0_Lannion.jpg) | Syced | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `test-other-002.jpg` | other | 0.0007 | 0.8036 | no | [1950 Jaguar Mark V 2.5 DHC, TC 24, Essen (TCE42662).jpg](https://commons.wikimedia.org/wiki/File:1950_Jaguar_Mark_V_2.5_DHC,_TC_24,_Essen_(TCE42662).jpg) | Matti Blume | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.en) |
| `test-other-003.jpg` | other | 0.0153 | 0.7889 | no | [Funchal (Madeira, Portugal), Rua de Santa Maria 58 -- 2025 -- 0835.jpg](https://commons.wikimedia.org/wiki/File:Funchal_(Madeira,_Portugal),_Rua_de_Santa_Maria_58_--_2025_--_0835.jpg) | Dietmar Rabich | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `test-other-004.jpg` | other | 0.0016 | 0.9929 | no | [Arte Brahman-Birigui-SP (5409855893).jpg](https://commons.wikimedia.org/wiki/File:Arte_Brahman-Birigui-SP_(5409855893).jpg) | Carlos Lopes from Uberaba-MG, Brasil | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `test-other-005.jpg` | other | 0.0000 | 0.9487 | no | [Animal horse.jpg](https://commons.wikimedia.org/wiki/File:Animal_horse.jpg) | Asampana Apɛgeyinɛ | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `test-other-006.jpg` | other | 0.0010 | 0.8745 | no | [2018 Romanital Gringo 1.2 (Changan).jpg](https://commons.wikimedia.org/wiki/File:2018_Romanital_Gringo_1.2_(Changan).jpg) | Rutger van der Maar | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `test-other-007.jpg` | other | 0.0001 | 0.7752 | no | [2007-12-17AdventFlowerShop02.jpg](https://commons.wikimedia.org/wiki/File:2007-12-17AdventFlowerShop02.jpg) | Wildfeuer | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `test-other-008.jpg` | other | 0.0002 | 0.8509 | no | [Food 15-07-2016(1).jpg](https://commons.wikimedia.org/wiki/File:Food_15-07-2016(1).jpg) | LN9267 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `test-other-009.jpg` | other | 0.0037 | 0.9285 | no | [Badesandalen in Fisch-Form.jpg](https://commons.wikimedia.org/wiki/File:Badesandalen_in_Fisch-Form.jpg) | Schwimmschule Steiner | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `test-other-010.jpg` | other | 0.0000 | 0.8587 | no | [A Spider-Man inspired toy that is build using Trebl bricks and can change over 100 different positions.jpg](https://commons.wikimedia.org/wiki/File:A_Spider-Man_inspired_toy_that_is_build_using_Trebl_bricks_and_can_change_over_100_different_positions.jpg) | Dutchdudedesign | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `test-other-011.jpg` | other | 0.0001 | 0.9186 | no | [20060414DSC 0089 (2644180662).jpg](https://commons.wikimedia.org/wiki/File:20060414DSC_0089_(2644180662).jpg) | Marufish from Alor Setar, Malaysia | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| `test-other-012.jpg` | other | 0.0059 | 0.8109 | no | [2022 - App EN6 9793 (52474720845).jpg](https://commons.wikimedia.org/wiki/File:2022_-_App_EN6_9793_(52474720845).jpg) | Web Summit | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `test-other-013.jpg` | other | 0.0031 | 0.9048 | no | [Charming Green Garage Doors.jpg](https://commons.wikimedia.org/wiki/File:Charming_Green_Garage_Doors.jpg) | Reyeyi26 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `test-other-014.jpg` | other | 0.0009 | 0.8304 | no | [20260803 183028 Gartenanlage Schätzl-Villa.jpg](https://commons.wikimedia.org/wiki/File:20260803_183028_Gartenanlage_Sch%C3%A4tzl-Villa.jpg) | ElisabethRied | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `test-other-015.jpg` | other | 0.0003 | 0.8504 | no | [Avocadro 01.jpg](https://commons.wikimedia.org/wiki/File:Avocadro_01.jpg) | Otuo-Akyampong Boakye | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `test-other-016.jpg` | other | 0.0003 | 0.9413 | no | [Fish in the rapids (236621316).jpg](https://commons.wikimedia.org/wiki/File:Fish_in_the_rapids_(236621316).jpg) | Gerry Thomasen from Nanaimo, Canada | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `test-other-017.jpg` | other | 0.0008 | 0.9503 | no | [20230905-USDA-OC-PSD-0278 Agriculture in the United States (United States Department of Agriculture) USDA images.jpg](https://commons.wikimedia.org/wiki/File:20230905-USDA-OC-PSD-0278_Agriculture_in_the_United_States_(United_States_Department_of_Agriculture)_USDA_images.jpg) | USDAgov | Public domain |
| `test-other-018.jpg` | other | 0.0000 | 0.5389 | no | [(25.0082743, 56.3191195) kalba.jpg](https://commons.wikimedia.org/wiki/File:(25.0082743,_56.3191195)_kalba.jpg) | Badir alloghani | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `test-other-019.jpg` | other | 0.0004 | 0.8754 | no | [Beaumaris Castle 2015 091.jpg](https://commons.wikimedia.org/wiki/File:Beaumaris_Castle_2015_091.jpg) | Photograph by Mike Peel (www.mikepeel.net). | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `test-other-020.jpg` | other | 0.0005 | 0.9561 | no | [Blue lizard.jpg](https://commons.wikimedia.org/wiki/File:Blue_lizard.jpg) | El súper tilín | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `cat.jpg` | cat | 0.9769 | 0.9812 | yes | [Brown tabby cat portrait close up 01.jpg](https://commons.wikimedia.org/wiki/File:Brown_tabby_cat_portrait_close_up_01.jpg) | Catzyofficial | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `dog.jpg` | dog | 0.9999 | 0.9957 | yes | [Labrador Retriever portrait.jpg](https://commons.wikimedia.org/wiki/File:Labrador_Retriever_portrait.jpg) | Herwig Kavallar | Public domain |

The held-out photos are in `ml/species-gate/test/`. Each file is the Commons copy with a width of
500 px (`sofa.jpg` is the original of 300 px). Each photo keeps its licence.

## The effect on the real cat and dog photos of notebook 06

The held-out Kaggle test set of notebook 06 has 2186 photos of real PetFinder.my cats and dogs.
These numbers only report; no fit and no choice uses them.

| Measure                                                       | Value      |
| ------------------------------------------------------------- | ---------- |
| Photos that pass the gate                                     | 0.9561     |
| Suggestions before the gate (species confidence 0.90 or more) | 2146       |
| Suggestions after the gate                                    | 2054       |
| Share of the suggestions that the gate keeps                  | **0.9571** |
| Accuracy of the kept suggestions                              | 0.9995     |

The aim was to keep at least 95 % of the suggestions; the gate keeps 95.7 %. For the 92 photos
that lose their suggestion, the form selects no type, and the shelter selects it with one click.

## All photos and their licences

`ml/species-gate/photos.csv` gives each of the 942 photos (916 fit photos and 26 held-out photos)
with its Commons title, source page, author and licence. The licences of all photos:

| Licence       | Photos |
| ------------- | ------ |
| CC BY-SA 4.0  | 346    |
| CC BY 2.0     | 136    |
| CC BY-SA 3.0  | 120    |
| CC0           | 111    |
| CC BY-SA 2.0  | 78     |
| CC BY 4.0     | 64     |
| Public domain | 54     |
| CC BY 3.0     | 24     |
| CC BY 2.5     | 6      |
| CC BY-SA 2.5  | 3      |

## Limits

- The held-out set has only 24 "other" photos and 2 cat and dog photos. It shows that the gate
  works on these photos; it is not a measure of the error rate of the gate on all photos.
- The Commons cat and dog photos are clearer than many shelter photos. Thus the gate lets 95.6 %
  of the Kaggle photos pass, but 93.9 % of the validation cat and dog photos of Commons.
- An animal that looks like a dog or a cat (for example a fox or a goat) can still pass the gate.

## How to run again

Run notebook 06 as `ml/notebooks/README.md` tells. The notebook downloads the fit photos to
`ml/data/species-gate/` (with a pause between two downloads) and stops when a photo does not have
the SHA-256 of `photos.csv`.
