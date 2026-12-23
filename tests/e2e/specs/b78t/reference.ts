/** In the browser: the reference values of the cream campaign list of Discover (the browse part, B-78). */
export function discoverReference() {
  const style = (selector: string) => getComputedStyle(document.querySelector(`.discover-list ${selector}`)!);
  const root = getComputedStyle(document.documentElement);
  const first = (value: string) => value.split(",")[0].replace(/"/g, "").trim();
  return {
    headingFont: first(style(".list-title").fontFamily),
    headingColor: style(".list-title").color,
    textFont: first(style(".card-amount").fontFamily),
    textColor: style(".card-amount").color,
    mutedColor: style(".card-summary").color,
    linkColor: style(".browse-link").color,
    buttonBackground: style(".list-chip[aria-pressed=true]").backgroundColor,
    labelFont: first(style(".campaign-label").fontFamily),
    monoFont: first(style(".list-chapter").fontFamily),
    demoLabelFont: first(style(".demo-label").fontFamily),
    // The design tokens of the status colours other than info, as hex values.
    tokens: Object.fromEntries(["success", "warning", "danger"].map((name) => [name, root.getPropertyValue(`--pk-color-${name}`).trim()])),
  };
}
