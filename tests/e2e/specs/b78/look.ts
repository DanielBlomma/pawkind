/**
 * In the browser: each fault of the look of Discover (B-78). Headings use Outfit, the small labels JetBrains Mono and
 * the other text Inter. A checkbox and a radio show no text, so their font is not checked. No element shows an old green
 * of the default theme. Inter and Outfit are loaded.
 */
export function lookFaults() {
  const oldGreens = ["rgb(22, 38, 30)", "rgb(74, 86, 79)", "rgb(31, 74, 54)"];
  const fonts = ["Inter", "Outfit", "JetBrains Mono"];
  const labels = ".demo-label, .campaign-label, .shelter-status, .moderation-type, .moderation-mark";
  const noText = "input[type=checkbox], input[type=radio]";
  const expected = (element: Element) =>
    element.matches("h1, h2, h3, h4") ? ["Outfit"] : element.matches(labels) ? ["JetBrains Mono"] : fonts;
  const faults: string[] = [];
  for (const element of document.body.querySelectorAll("*")) {
    if (!element.checkVisibility()) continue;
    const style = getComputedStyle(element);
    const font = style.fontFamily.split(",")[0].replace(/"/g, "").trim();
    const name = `${element.tagName.toLowerCase()}.${element.className}`;
    if (!element.matches(noText) && !expected(element).includes(font)) faults.push(`${name}: font ${font}`);
    const colours = [style.color, style.backgroundColor, style.borderTopColor, style.borderBottomColor];
    if (colours.some((colour) => oldGreens.includes(colour))) faults.push(`${name}: old green`);
  }
  const loaded = new Set([...document.fonts].filter((face) => face.status === "loaded").map((face) => face.family));
  for (const font of ["Inter", "Outfit"]) if (!loaded.has(font)) faults.push(`${font} is not loaded`);
  return faults;
}
