# PawKind design

This document gives the research, the design principles and the chosen visual direction for the PawKind look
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
| [JustGiving](https://www.justgiving.com/) | Search first, with a large field and a clear button. One brand colour. | The search field stays first in the campaign list. One brand colour for actions and links. |
| [charity: water](https://www.charitywater.org/) | A photo-led page in short sections, each with one headline, and proof photos of the use of the money. | Discover as short chapters, with the newest update close to the money. |

Two other sites (Petfinder.my and Kitabisa) blocked the headless browser, so we did not examine them.

For the demo animal drawings, we examined the animal pictures of these pet adoption sites:

| Site | What we saw | What we use |
| --- | --- | --- |
| [Dogs Trust](https://www.dogstrust.org.uk/) | Drawn dogs in one warm colour with dark details, happy eyes, a smile, a collar with a tag and a small shadow on the ground. Icons in one rust colour on cream. | A friendly face, a collar with a tag and a ground shadow. One warm colour for each animal. |
| [Cats Protection](https://www.cats.org.uk/) | A simple cat shape in the logo, in one brand colour. | A clear, simple outline that a person knows at once. |
| [RSPCA](https://www.rspca.org.uk/findapet) | The animal of the logo sits in a rounded square. | The animal sits in the middle of a soft round shape. |

Petfinder and Blue Cross blocked the headless browser, so we did not examine them.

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

## Direction: Daniel's mock

Daniel picked his own mock and 6 sketches on 2026-12-18. They replace the 3 earlier directions (Warm Clay, Calm Garden
and Sunny Shelter). The look is cinematic and warm: dark forest green sections with cream text, light cream sections,
one marigold accent, a big bold sans headline and large animal photos. Each section of Discover is a "chapter".

| Token | Light section (default theme) | Dark section (`pk-dark`) |
| --- | --- | --- |
| Surface / raised surface | `#F7F1E3` cream / `#FFFDF8` | `#07170F` dark green / `#000000` black (header, footer) |
| Text / muted text | `#10241B` / `#43574D` | `#F5EFE3` cream / `#9DB3A6` |
| Action (button) / text on it | `#10241B` dark green / `#FFF8EA` | `#E3A93B` marigold / `#07170F` |
| Link | `#10241B` | `#F5EFE3` |
| Accent (chapter labels, progress bar) | `#8A4B00` dark amber | `#E3A93B` marigold |
| Focus | `#A34A00` | `#E3A93B` |

- The default theme has the light colours. An element with the class `pk-dark` (the header, the dark chapters, the
  closing part and the footer) gets the dark section colours through the same `--pk-color-*` properties. The token
  test checks the contrast pairs of both colour sets.
- The campaign list of Discover has the class `pk-cream`: the cream, the white cards and the dark green text of the
  artifact (B-96). The token test checks its contrast pairs too.
- The high-contrast theme stays a separate light theme with black text and borders, also in the dark and cream
  sections.
- The dark section colours are the hex values of Daniel's artifact (`docs/design/artifact/`, B-92). Where the
  artifact shows black, the app is black (#2824).
- Fonts (B-92, from the artifact): Inter for the text, Outfit for the headings and the brand, JetBrains Mono for small
  labels (tokens `--pk-font-family`, `--pk-font-display`, `--pk-font-mono`). All are SIL Open Font License 1.1. The
  app hosts the latin and latin-ext subsets in `apps/web/app/fonts/`, with the licences. The system font is the
  fallback. Each page uses them as Discover does (B-78): Outfit for the headings h1 to h4, Inter for the Demo and
  campaign labels (as on the Discover cards), JetBrains Mono for the shelter status and moderator labels, and Inter
  for the other text.
- The page look of the Discover cream list (B-78): a page wraps its content in the `Page` component of the design
  system (`packages/design-system/src/page.tsx` and `page.css`). It gives the full-width cream surface (`pk-cream`),
  the page spacing, the Discover card (`pk-card`), the pill buttons, pill fields and status messages with the card
  radius. All rules are under `.pk-page`, so a page without `Page` does not change. The campaign page and the
  donation flow use it; the other page groups follow in plan-b87-b78 tasks 4 to 6.
- The header and the footer of each page are a port of the artifact header and the bottom row of its footer. Each
  link has a 44x44 CSS px target with the look of the artifact (#2808). The footer links to Help, Settings and the
  other language.
- Discover (#2551, #2776): the hero with the counts of the API, Chapter 01 (the shelter map, B-75), Chapter 02 (Milo's
  demo story as a film panel with four scenes and the API amount of Milo, #2777), Chapter 03 (the type-of-help chips
  and the campaign cards: the first 4 cards and a "See all N campaigns" button), Chapter 04 (how it works), the cards
  for shelters and sponsors, and the closing part. All of it is a port of the artifact (B-96), but the map comes
  before the story (Daniel, #3527). The footer is on each page.

### Demo photos

The hero photo and the Chapter 02 photo of Discover are the AI-made photos of Daniel's artifact
(`docs/design/artifact/images/`, #2828). Daniel confirms that they are legal to publish. The app hosts them in
`apps/web/public/photos/` (`hero.jpg` and `story.jpg`). Each photo shows a visible Demo label, and the Chapter 02 photo
has an alt text that says that it is a demo photo. No photo comes from the Kaggle data.

The four demo shelters (B-75) use crops of the same two AI-made photos as their page photos
(`apps/web/public/photos/shelters/{shelter id}.jpg`, 640 x 480 px, encoded again without metadata). No person
is on them. The demo team persons are invented, have no photo and are marked Demo (#2111, #2127).

### Demo drawings

The campaign cards, the campaign pages and the shelter dashboard show one local SVG drawing for each species
(`apps/web/public/demo/dog.svg` and `cat.svg`), because PawKind is for dogs and cats only (#2742). The drawings are
not photos of the animals, and no drawing comes from the Kaggle data.

- Each animal sits in front view and looks at the user, with a smile, pink cheeks, a cream chest and paws, and a
  forest collar with a marigold tag.
- The outline is a warm dark brown, 2 units wide with round joins. Each drawing has a light tint of the palette as the
  background (sage, light marigold or light peach), a soft circle behind the animal and a ground shadow.
- The viewBox is `0 0 160 90` (16:9), and each shape stays inside it, so no part is cut at any width.
- A drawing has no text, no external link and no transform. The Demo mark and the text alternative are in the page,
  from the message files.

## Scales

The scales do not change with the colours, so each direction uses the same steps (`packages/design-system/src/scales.ts`).

- Type: 0.875, 1, 1.25, 1.5, 1.75, 2 and 2.25 rem. Line height 1.5 for text and 1.25 for headings.
- Space: 0.25, 0.5, 1, 1.5, 2 and 3 rem.
- Radius: 0.75rem, 1rem, 1.25rem and pill.
- Shadow: a small and a medium neutral shadow. The high-contrast theme uses borders, not shadows.
