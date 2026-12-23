/**
 * In the browser, on Discover: the look of the cream list (B-78 T3). The section surface, a campaign card, the
 * "See all" pill, the selected chip (a filled pill) and the border of a chip (an outline pill and a field border).
 */
export function discoverLook() {
  const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
  const card = style(".discover-list .browse-card");
  const pill = style(".list-see-all");
  const chip = style(".list-chip[aria-pressed=true]");
  const field = style(".list-chip:not([aria-pressed=true])");
  return {
    surface: style("#campaigns").backgroundColor,
    card: { radius: card.borderTopLeftRadius, background: card.backgroundColor, shadow: card.boxShadow },
    // The same keys as pillShape of creamPage.ts.
    button: {
      radius: pill.borderTopLeftRadius,
      border: pill.borderTopWidth,
      padding: `${pill.paddingTop} ${pill.paddingRight}`,
      weight: pill.fontWeight,
    },
    primary: { background: chip.backgroundColor, color: chip.color },
    outline: { color: field.color, border: field.borderTopColor },
    field: { border: field.borderTopWidth, colour: field.borderTopColor },
  };
}
