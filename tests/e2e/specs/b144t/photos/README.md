# Test photos of the cat-or-dog suggestion (B-144, B-173)

Open-licensed photos from Wikimedia Commons for the e2e tests in `tests/e2e/specs/b144t`. Each photo keeps its
original licence. Change: resized to a longest side of 640 px and saved again as JPEG, with no metadata. sofa.jpg has
no change: it is the original file (300 px), the same as `ml/species-gate/test/sofa.jpg`.

| File | Title | Author | Source | Licence |
|------|-------|--------|--------|---------|
| cat.jpg | Brown tabby cat portrait close up 01 | Catzyofficial | [Commons](https://commons.wikimedia.org/wiki/File:Brown_tabby_cat_portrait_close_up_01.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| dog.jpg | Labrador Retriever portrait | Herwig Kavallar | [Commons](https://commons.wikimedia.org/wiki/File:Labrador_Retriever_portrait.jpg) | Public domain |
| apple.jpg | Red Apple | Abhijit Tembhekar | [Commons](https://commons.wikimedia.org/wiki/File:Red_Apple.jpg) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| bicycle.jpg | Bicycle in Amsterdam | Javier Vieras | [Commons](https://commons.wikimedia.org/wiki/File:Bicycle_in_Amsterdam.jpg) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| car.jpg | 2019 Toyota Corolla Icon Tech VVT-i Hybrid 1.8 | Vauxford | [Commons](https://commons.wikimedia.org/wiki/File:2019_Toyota_Corolla_Icon_Tech_VVT-i_Hybrid_1.8.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| sofa.jpg | Sofa | Marco Hertwig | [Commons](https://commons.wikimedia.org/wiki/File:Sofa.jpg) | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |

The resized copy of car.jpg is under CC BY-SA 4.0, the same as the original.

With the real model and the gate of `ml/models/species-manifest.json`, the API gives: cat.jpg cat 0.98 and dog.jpg
dog 0.996. The gate (B-173) says that car.jpg and sofa.jpg are not a cat or a dog, thus they get no suggestion
(without the gate: dog 0.94 and dog 0.96). apple.jpg (dog 0.84) and bicycle.jpg (cat 0.55) get no suggestion
because of the gate and the low confidence. The shelter selects the type.
