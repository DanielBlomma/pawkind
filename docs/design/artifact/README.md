# Artifact snapshot of Discover (B-92)

This folder is the fixed source of Daniel's Discover design. The Discover port (plan-b76-b92) copies its markup and
CSS, and an automatic picture test compares the app with it.

- Source: Daniel's design artifact on claude.ai. The link is in the project memory, decision #2748. The repo does
  not keep the link, because it has a share key.
- Date of the snapshot: 2026-12-20.
- The photos are AI-made, and Daniel permits their use (#2828). The fonts are Outfit, Inter and JetBrains Mono,
  under the SIL Open Font License 1.1 (the `*-OFL.txt` files in `fonts/`).

## Files

| File | Contents |
| --- | --- |
| `discover.html` | The rendered Discover markup and CSS of the artifact, with no scripts. |
| `source/Main.dc.html` | The source file of the artifact, with its logic and the map section. Use it for the port. |
| `images/` | The hero photo and the Chapter 01 photo. |
| `fonts/` | `fonts.css` and the woff2 files, only the latin and latin-ext subsets. |
| `discover-1280.png`, `discover-390.png` | The reference pictures: the full page at 1280 and 390 CSS px. |
| `discover-top-1280.png`, `discover-top-390.png` | The reference pictures of B-96: the top of the page to the end of Chapter 01. |

The snapshot changes the artifact in these ways only:

1. It removes all scripts and the `base` element, so that the page works with no network.
2. It points the photos and the fonts to the local files.
3. It removes the map section (`#map`), because the shelter map is B-75. Thus How it works comes after Chapter 02.
4. It adds `data-pk-mask="NAME"` to each field that shows API data.

## The masked fields

The test covers these fields with a mask, because the API gives their contents. The port must put the same
`data-pk-mask` names on the same elements, in the same order.

| Name | Element in the artifact |
| --- | --- |
| `hero-campaigns` | The hero bar text "Live · 6 open campaigns". |
| `hero-shelters` | The hero bar text "4 shelters · Kuala Lumpur · …". |
| `featured-amount` | The amount block of Chapter 01 ("RM 120 raised of RM 500", "24% funded"). |
| `card-photo` | The photo area of each campaign card. |
| `card-meta` | The line "MEDICAL · DOG · SELANGOR" of each card. |
| `card-title` | The title of each card. |
| `card-summary` | The summary of each card. |
| `card-amount` | The amount line and the percent of each card. |
| `card-bar` | The progress bar of each card. |
| `see-all` | The link "See all 6 campaigns". |

First, the test checks that the app has the same mask names in the same order, and the same number of texts in
each field. A text is a group of adjacent text nodes under one parent, because React can split one value. Then it
copies each reference text into the app text at the same position. It keeps the app elements and styles, and it
does not change the photos and the bars. Thus the length of the API text does not change the page height.
The card frames, the grid and all other parts stay visible in the comparison. The port must show 4 cards in the
grid, as the artifact does, else the page height is different.

## The picture test

`tests/e2e/specs/b92/artifact.spec.ts` opens `/en` at 1280 and 390 CSS px and compares the full page with the
reference picture. It masks the fields above, uses `threshold: 0` (each colour change counts) and fails when more
than 2 % of the pixels are different. A second test compares this snapshot with the same pictures, to prove the
masks and the steps.

Run it as the other e2e tests (`tests/e2e/README.md` and the root README):

```sh
cd tests/e2e
pnpm exec playwright test specs/b92 --project=chromium --no-deps
```

## The picture test of the top part (B-96)

`tests/e2e/specs/b96/top.spec.ts` compares the page from the top to the end of Chapter 01 (`#story`) with the
`discover-top-*.png` pictures. It masks only `hero-campaigns`, `hero-shelters` and `featured-amount`, and it uses the
same limits (threshold 0, at most 2 % different pixels). Both pages have reduced motion, because the snapshot shows
the artifact with no animation.

At 1280 the reference is the pure artifact. At 390 the artifact breaks the accessibility rules of #2808 (the panel
texts overlap, and the text on the photos has a contrast of 1.0 to 2.7). Thus at 390 the reference is the artifact
with the corrections in `tests/e2e/specs/b96/fixes390.ts` (a decision of the orchestrator): a 70 % veil on the two
photos, the panel texts in the flow, and one column of scenes. Each rule there gives its #2808 reason.

Make these pictures again with `--grep "artifact copy top" --update-snapshots`.

## Make the snapshot again

1. Open a shell in `tests/e2e`.
2. Set `ARTIFACT_URL` to the link of decision #2748.
3. Run `node artifact/snapshot.mjs`. It opens the artifact in Chromium with a normal Chrome user agent, because
   Cloudflare blocks the default user agent. It writes `discover.html`, `source/`, `images/` and `fonts/`.
4. Make the reference pictures again from the snapshot only:

   ```sh
   pnpm exec playwright test specs/b92 --project=chromium --no-deps --grep "artifact copy" --update-snapshots
   ```

5. Look at the pictures, and commit the folder.

Caution: always use `--grep "artifact copy"` with `--update-snapshots`. Without it, the app test writes the app
picture over the reference picture.
