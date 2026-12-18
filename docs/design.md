# PawKind design

This document gives the research, the design principles and the proposed visual directions for the PawKind look
(B-51). The direction is warm, friendly and calm, for animal lovers in Malaysia. The design changes only the look. It
does not change the flow, the routes, the form fields or the business rules.

## Research

We examined these donation and pet adoption sites on a phone width of 390 CSS px in December 2026. We used them only
for ideas. We did not copy their code, text or design.

| Site | What we saw | What we use |
| --- | --- | --- |
| [GoFundMe, animal fundraisers](https://www.gofundme.com/discover/animal-fundraiser) | Large, short headings. A list of campaigns with a photo, a short title, a thin round progress bar and the raised amount. Pill buttons. Much white space. | One clear progress bar with the amount as text. Round shapes. Space around each card. |
| [Best Friends Animal Society](https://bestfriends.org/) | A warm orange brand with a deep blue-green. Serif headings. A large animal photo first. | Warm colours next to one deep calm colour. The animal comes first on a card. |
| [SPCA Selangor](https://www.spca.org.my/) | A Malaysian shelter. A friendly line drawing in the logo. Two large calls to action (Adopt, Donate). | A local, friendly tone. One clear primary action. |
| [Battersea](https://www.battersea.org.uk/) | Strong orange buttons and bold headings. Clear blocks of text. | A strong colour only for the primary action. |
| [JustGiving](https://www.justgiving.com/) | Search first, with a large field and a clear button. One brand colour. | The search field stays first on Discover. One brand colour for actions and links. |

Two other sites (Petfinder.my and Kitabisa) blocked the headless browser, so we did not examine them.

## Design principles

1. **The animal comes first.** Each card and each campaign page starts with the animal: the drawing, the name and the
   need. Decoration never pushes the animal or the Donate action down.
2. **One warm colour, one calm colour.** A warm neutral background and one deep colour for actions and links. An accent
   colour is only decoration and never carries information.
3. **Soft, not loud.** Round corners, soft shadows and much space. No function needs animation, hover or drag.
4. **Readable for all.** Normal text has 4.5:1 or more, and large text and UI parts have 3:1 or more, in each theme.
   Status never shows by colour alone. Primary targets are 44×44 CSS px or more from 320 CSS px.
5. **Few choices.** The new look adds no new choices, fields or steps. Simple and easy stays the main principle.

These principles apply to each direction below.

## Direction: waiting for the choice of Daniel

Daniel picks one direction from screenshots of Discover and a campaign page at 390 CSS px. The team changes the
default theme and the pages only after his choice. Until then, the 3 directions are candidate token sets in
`packages/design-system/src/candidates/`. The app does not use them. The token test checks the contrast pairs of each
candidate, the default theme and the high-contrast theme (52 text, UI, focus, error and disabled pairs). Each font is
a self-hosted font with the SIL OFL licence and a system font as fallback. The team adds only the font of the chosen
direction. No page loads a font from an external server.

| | Warm Clay | Calm Garden | Sunny Shelter |
| --- | --- | --- | --- |
| Idea | Terracotta and cream | Sage green and sand | Deep teal with a marigold accent |
| Why | The warmest look. Serif headings feel personal, like a letter from the shelter. | The calmest look. A very readable font helps each reader. | The friendliest look. It keeps the teal of the app now and adds a happy warm accent. |
| Surface / card | `#FBF5EE` / `#FFFFFF` | `#F3F1E8` / `#FFFFFF` | `#FFF8EA` / `#FFFFFF` |
| Text / muted text | `#2B211C` / `#5C4D44` | `#1E2A23` / `#4A574F` | `#1D2833` / `#4A5663` |
| Action / link | `#A3402A` / `#9A3A25` | `#2E6A4E` / `#2E6A4E` | `#0D5C6B` / `#0D5C6B` |
| Focus | `#1D5E78` | `#A8501C` | `#B3471B` |
| Accent (decoration only) | none | none | `#F4B03E` |
| Font | Lora for headings, system font for text | Atkinson Hyperlegible | Nunito |
| Type scale (h1 / h2 / text) | 2 / 1.5 / 1 rem | 1.75 / 1.25 / 1 rem | 2.25 / 1.5 / 1 rem |
| Radius (card / control) | 1rem / 0.75rem | 1rem / pill | 1.25rem / 0.75rem |
| Card style | White card, thin warm border, medium shadow | Flat white card, small shadow, tinted header | White card with a marigold top band and a medium shadow |

The high-contrast theme stays a separate theme with black text and borders in each direction.

## Scales

The scales do not change with the colours, so each direction uses the same steps (`packages/design-system/src/scales.ts`).

- Type: 0.875, 1, 1.25, 1.5, 1.75, 2 and 2.25 rem. Line height 1.5 for text and 1.2 for headings.
- Space: 0.25, 0.5, 1, 1.5, 2 and 3 rem.
- Radius: 0.75rem, 1rem, 1.25rem and pill.
- Shadow: a small and a medium neutral shadow. The high-contrast theme uses borders, not shadows.
