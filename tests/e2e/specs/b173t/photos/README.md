# Edge photos of the B-173 tests

Two photos made from the open-licensed photos of `tests/e2e/specs/b144t/photos` (see the README there). Each photo
keeps the licences of its sources.

| File | Made from | Change | Licence |
|------|-----------|--------|---------|
| small-cat.jpg | sofa.jpg ("Sofa", Marco Hertwig, [Commons](https://commons.wikimedia.org/wiki/File:Sofa.jpg)) and cat.jpg ("Brown tabby cat portrait close up 01", Catzyofficial, [Commons](https://commons.wikimedia.org/wiki/File:Brown_tabby_cat_portrait_close_up_01.jpg)) | The sofa photo at 2 times its size, with the cat photo at 20 % of the width in the bottom right corner | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) (sofa), with the cat under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| hidden-cat.jpg | cat.jpg (as above) | The left half is covered with a brown block | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

With the real model and the gate, the API gives: small-cat.jpg no suggestion (the gate refuses it), and hidden-cat.jpg
cat. The tests accept Cat or no type, never Dog.
