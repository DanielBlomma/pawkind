# B-122: the photo tips with 9 test photos

Daniel tested the photo tips on staging with one dog photo on 2026-12-22, and said that some things must be better.
This file gives the test photos, the tips that the app showed for each photo, and what was wrong, unclear or missing.
The new tips come from this table.

The tips are fixed texts in `apps/web/messages/en.json` and `ms.json` (`DraftEditor.tips`), with the keys in
`apps/web/lib/photoTips.ts`. They are advice only, with the label Suggestion. They never give a score, and they never
block the upload or Publish (memory #2131, #2731).

## How we tested

1. On 2026-12-23, a Playwright script opened "Try the demo shelter", then "New campaign", in a new browser at 390 px.
2. It uploaded the photo at step 1, checked the preview, and pushed Continue.
3. It typed the facts, added a vet file, and pushed "Save as draft". Then it opened "Edit draft".
4. It read the "Photo tips" section, then pushed Preview and "Approve and publish".

Each of the 9 photos got to Published in en and in ms (18 of 18 runs). No tip blocked the upload or Publish.

## The test photos

The photos are not in the repo. Each photo is open-licensed. Get it again from its source page.

| # | Photo | Source | Author | Licence |
|---|-------|--------|--------|---------|
| 1 | Tabby cat, very close, eyes down | [Commons](https://commons.wikimedia.org/wiki/File:Brown_tabby_cat_portrait_close_up_01.jpg) | Catzyofficial | CC BY 4.0 |
| 2 | Dog at night, flash, eyes glow, far | [Commons](https://commons.wikimedia.org/wiki/File:Brown_and_white_dog_with_eyes_reflecting_light_at_night,_Bangladesh.jpg) | A S M Jobaer | CC BY-SA 4.0 |
| 3 | Spitz dog, close, sun behind the dog | [Commons](https://commons.wikimedia.org/wiki/File:01_Finnish_Spitz._Backlit_Ginger.jpg) | Noël Zia Lee | CC BY 2.0 |
| 4 | Dog that runs, motion blur | [Flickr](https://www.flickr.com/photos/25719958@N06/3150023293) | SamJJordan | CC BY-SA 2.0 |
| 5 | Dog in a cage, bars in front, a hand | [Flickr](https://www.flickr.com/photos/157635012@N07/46975825985) | Artem Beliaikin | CC BY 2.0 |
| 6 | Dog in water, from behind, no face | [Flickr](https://www.flickr.com/photos/22768390@N00/4656973105) | nikoretro | CC BY-SA 2.0 |
| 7 | Black cat in a dark room, only eyes | [Flickr](https://www.flickr.com/photos/117241823@N04/23343368150) | [Alan] | CC BY-SA 2.0 |
| 8 | Samoyed dog in daylight, a good photo | [Flickr](https://www.flickr.com/photos/34635108@N04/4395508014) | Caninest | CC BY 2.0 |
| 9 | Cat that runs on snow, motion blur | [Flickr](https://www.flickr.com/photos/28652129@N06/5417094666) | Anne Worner | CC BY-SA 2.0 |

## The old tips for each photo

The old tips were the same for each photo:

- L: "Take the photo in daylight, without flash."
- E: "Hold the camera at the eye level of the animal."
- B: "Use a simple background, so the animal is easy to see."

| # | What is wrong in the photo | Helps | What is wrong, unclear or missing in the tips |
|---|----------------------------|-------|-----------------------------------------------|
| 1 | Too close: the ears and the chin are cut, the eyes look down | E | No tip says "show all of the face" |
| 2 | Flash at night, the eyes glow, the dog is small | L | No tip says "go close". L does not say why: flash makes the eyes glow |
| 3 | The sun is behind the dog, the face is a little dark | L | L says "daylight" but not where the light must be |
| 4 | Motion blur, the dog runs | none | No tip about a sharp photo: wait for a calm animal, hold the phone still |
| 5 | Cage bars in front of the face, a hand in the photo | B | "Simple background" is unclear: the bars are in front, not behind |
| 6 | The dog is seen from behind, no face | E | No tip says "show the face" |
| 7 | Too dark, only the eyes show | L | L helps. "Turn off the flash" is clearer than "without flash" |
| 8 | Good: daylight, eye level, the face is clear | L, E, B | The tips are correct. The dog is a little small, so "go close" helps |
| 9 | Motion blur, the cat runs | none | Same as photo 4 |

Two things that the photos show, for all photos:

- The tips show only in "Edit draft", after step 3. The shelter sees no tip at step 1, just after the upload.
- A logged-in shelter sees the tips without the photo, because the API keeps no photo (memory #2738).

These two points are not in this task: plan-b66 changes the photo step.

## The new tips

Each tip starts with what to do. There are still three tips, so the list stays short (memory #2215).

| Key | en | ms | Photos |
|-----|----|----|--------|
| light | Use daylight, with the light behind you. Turn off the flash. | Gunakan cahaya siang, dengan cahaya di belakang anda. Matikan denyar. | 2, 3, 7 |
| face | Go close, at the eye level of the animal, with no cage bars in front. Show all of its face. | Dekati haiwan pada paras matanya, tanpa jeriji sangkar di hadapan. Tunjukkan seluruh mukanya. | 1, 2, 5, 6, 8 |
| still | Wait until the animal is calm. Hold the phone still, so the photo is sharp. | Tunggu sehingga haiwan tenang. Pegang telefon dengan stabil, supaya foto tidak kabur. | 4, 9 |

The old tip "simple background" is gone. Its real problem in the test photos was the cage bars, and the face tip now
gives that. Each test photo has a minimum of one tip that tells the shelter what to change.

## Open question

The tips are fixed: each photo gets the same three tips. Tips that change with the photo (for example "the photo is
dark" or "the photo is blurred") need a check of the photo, and are a larger change. Daniel decides if we build them.
