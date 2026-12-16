# @pawkind/design-system

Shared design tokens, themes and base components for PawKind.

- `src/tokens.ts`: the semantic colour tokens of each theme (`default` and `high-contrast`), the font stack, the sizes,
  and the list of foreground and background pairs that the components use. `themeCss()` makes the CSS custom properties.
- `src/styles.css`: the component styles. They use only the `--pk-*` custom properties.
- `src/components.tsx`: native components: `Button`, `Link`, `TextField`, `Select`, `Checkbox`, `Radio`,
  `StatusMessage` and `Card`. All text comes from props.

To use the high-contrast theme, set `data-theme="high-contrast"` on the `html` element.

`pnpm test` checks each pair of each theme against the WCAG 2.x contrast ratios: 4.5:1 for normal text, and 3:1 for
large text and UI components. The pairs include the focus, error and disabled states. This test is a design check,
not a WCAG conformance claim.
