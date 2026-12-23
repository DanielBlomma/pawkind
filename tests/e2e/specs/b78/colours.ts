/**
 * In the browser: each colour fault (B-78). No element shows an old green of the default theme. Outside Discover,
 * the text colour of each visible element in main that can show text is a token colour (as rgb values): of the cream
 * section in a pk-cream part (the Page of the design system), else of the default theme.
 */
export function colourFaults(allowed: { page: string[]; cream: string[] }) {
  const oldGreens = ["rgb(22, 38, 30)", "rgb(74, 86, 79)", "rgb(31, 74, 54)"];
  const faults: string[] = [];
  for (const element of document.body.querySelectorAll("*")) {
    if (!element.checkVisibility()) continue;
    const style = getComputedStyle(element);
    const name = `${element.tagName}.${element.className}`;
    const colours = [style.color, style.backgroundColor, style.borderTopColor, style.borderBottomColor];
    if (colours.some((colour) => oldGreens.includes(colour))) faults.push(`${name}: old green`);
    const noText = element.matches("img, input[type=checkbox], input[type=radio]");
    // The public shelter page (B-75) and the edit bar of its ?edit=demo mode are an artifact port (#2748), the same as
    // Discover, so they have the artifact colours.
    const artifact = element.closest(".discover, .shelter-public, .edit-bar");
    const checked = element.closest("main") && !artifact && !noText;
    const tokens = element.closest(".pk-cream") ? allowed.cream : allowed.page;
    if (checked && !tokens.includes(style.color)) faults.push(`${name}: colour ${style.color}`);
  }
  return faults;
}
