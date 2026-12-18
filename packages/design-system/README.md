# @pawkind/design-system

Shared design tokens, themes and base components for PawKind.

- `src/tokens.ts`: the entry for the tokens. The colour tokens of each theme are in `src/themes/` (`default` and
  `high-contrast`). `src/contrastPairs.ts` has the foreground and background pairs that the components use.
  `src/scales.ts` has the font stack and the sizes: the type, space, radius and shadow scales. `themeCss()` in
  `src/themeCss.ts` makes the CSS custom properties.
- `src/candidates/`: the 3 candidate looks of B-51 (docs/design.md). The app does not use them until Daniel picks one.
- `src/styles.css`: the component styles. They use only the `--pk-*` custom properties.
- `src/components.tsx`: native components: `Button`, `Link`, `TextField`, `Select`, `Checkbox`, `Radio`,
  `StatusMessage` and `Card`. All text comes from props.

To use the high-contrast theme, set `data-theme="high-contrast"` on the `html` element.

`pnpm test` checks each pair of each theme and of each candidate against the WCAG 2.x contrast ratios: 4.5:1 for
normal text, and 3:1 for large text and UI components. The pairs include the focus, error and disabled states. This test is a design check,
not a WCAG conformance claim.
