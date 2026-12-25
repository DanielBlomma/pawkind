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
| `source/Main.dc.html` | The source file of the artifact, with its logic. Use it for the port. |
| `images/` | The hero photo and the Milo story photo. |
| `fonts/` | `fonts.css` and the woff2 files, only the latin and latin-ext subsets. |
| `discover-1280.png`, `discover-390.png` | The reference pictures of B-96: the page below the header at 1280 and 390 CSS px. |

The snapshot changes the artifact in these ways only:

1. It removes all scripts and the `base` element, so that the page works with no network.
2. It points the photos and the fonts to the local files.
3. It adds `data-pk-mask="NAME"` to each field that shows API data. In the map section (`#map`, B-75) it also puts
   the count of the heading in a span, and it removes the template spans of each map field (they have no style), so
   that each map field is one text, as in the app.

Until B-75 the snapshot removed the map section. Since B-75 the map is in the app, so the snapshot and the reference
pictures have it again (the same artifact, made again on 2026-12-23 with no other change).

The snapshot keeps the section order of the artifact, with the map as Chapter 03. Daniel decided another order
(#3527, B-182): the map is Chapter 01, directly before the Milo story. The picture tests move the map in the opened
snapshot and write the new chapter numbers (`tests/e2e/specs/b92/order.ts`), so the reference pictures show the new
order.

## The masked fields

The test covers these fields with a mask, because the API gives their contents. The port must put the same
`data-pk-mask` names on the same elements, in the same order.

| Name | Element in the artifact |
| --- | --- |
| `hero-campaigns` | The hero bar text "Live · 6 open campaigns". |
| `hero-shelters` | The hero bar text "4 shelters · Kuala Lumpur · …". |
| `featured-amount` | The amount block of the Milo story ("RM 120 raised of RM 500", "24% funded"). |
| `card-photo` | The photo area of each campaign card. |
| `card-meta` | The line "MEDICAL · DOG · SELANGOR" of each card. |
| `card-title` | The title of each card. |
| `card-summary` | The summary of each card. |
| `card-amount` | The amount line and the percent of each card. |
| `card-bar` | The progress bar of each card. |
| `see-all` | The link "See all 6 campaigns". |
| `map-count` | The count of the map heading ("Four shelters."). |
| `map-dot` | The label of each dot on the map. |
| `map-name`, `map-place`, `map-campaigns` | The name, the place line and the campaign count of each shelter row. |
| `map-showing`, `map-shelter` | The "Now showing" line and the shelter name of the card. |
| `map-title`, `map-percent`, `map-bar`, `map-amount` | Each campaign of the card. |

First, the test checks that the app has the same mask names in the same order, and the same number of texts in
each field. A text is a group of adjacent text nodes under one parent, because React can split one value. Then it
copies each reference text into the app text at the same position. It keeps the app elements and styles, and it
does not change the photos and the bars. Thus the length of the API text does not change the page height.
The card frames, the grid and all other parts stay visible in the comparison. The port must show 4 cards in the
grid, as the artifact does, else the page height is different.

## The picture test (B-96)

`tests/e2e/specs/b96/page.spec.ts` opens `/en` at 1280 and 390 CSS px and compares all of the page below the header
with the reference picture. It opens the picture web app (`pictureURL` in `tests/e2e/webServers.ts`), because other
tests add shelters and campaigns at the same time. Its API (`tests/e2e/pictureApi.ts`) gives the artifact data: the
4 seed shelters and at most 2 campaigns of Paws Haven KL. It masks the fields above, uses `threshold: 0` (each colour change counts) and fails when
more than 2 % of the pixels are different. Both pages have reduced motion, because the snapshot shows the artifact
with no animation. A second test compares this snapshot with the same pictures, to prove the masks and the steps.
The header and the footer bar have their own test (`tests/e2e/specs/b92/shell.spec.ts`).

At 1280 the reference is the pure artifact. At 390 the artifact breaks the accessibility rules of #2808 (the panel
texts overlap, and the text on the photos has a contrast of 1.0 to 2.7). Thus at 390 the reference is the artifact
with the corrections in `tests/e2e/specs/b96/fixes390.ts` (a decision of the orchestrator): a 70 % veil on the two
photos, the panel texts in the flow, and one column of scenes. Each rule there gives its #2808 reason.

The app differs from the artifact on purpose in these places, which are inside the 2 %: the chip labels come from
the message files (#2717), the selected chip has a check mark, How it works keeps the true step texts (#2827), and
the button boxes of the Kuala Lumpur and Selangor dots shift apart (the dots stay), so each has its own 44 px area.

Run it as the other e2e tests (`tests/e2e/README.md` and the root README):

```sh
cd tests/e2e
pnpm exec playwright test specs/b96/page.spec.ts --project=chromium --no-deps
```

## Make the snapshot again

1. Open a shell in `tests/e2e`.
2. Set `ARTIFACT_URL` to the link of decision #2748.
3. Run `node artifact/snapshot.mjs`. It opens the artifact in Chromium with a normal Chrome user agent, because
   Cloudflare blocks the default user agent. It writes `discover.html`, `source/`, `images/` and `fonts/`.
4. Make the reference pictures again from the snapshot only:

   ```sh
   pnpm exec playwright test specs/b96/page.spec.ts --project=chromium --no-deps --grep "artifact copy" --update-snapshots
   ```

5. Look at the pictures, and commit the folder.

Caution: always use `--grep "artifact copy"` with `--update-snapshots`. Without it, the app test writes the app
picture over the reference picture.
