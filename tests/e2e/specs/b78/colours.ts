/**
 * In the browser: each colour fault (B-78). No element shows an old green of the default theme. Outside Discover,
 * the text colour of each visible element in main that can show text is a colour of the default theme (allowed, as rgb values).
 */
export function colourFaults(allowed: string[]) {
  const oldGreens = ["rgb(22, 38, 30)", "rgb(74, 86, 79)", "rgb(31, 74, 54)"];
  const faults: string[] = [];
  for (const element of document.body.querySelectorAll("*")) {
    if (!element.checkVisibility()) continue;
    const style = getComputedStyle(element);
    const name = `${element.tagName}.${element.className}`;
    const colours = [style.color, style.backgroundColor, style.borderTopColor, style.borderBottomColor];
    if (colours.some((colour) => oldGreens.includes(colour))) faults.push(`${name}: old green`);
    const noText = element.matches("img, input[type=checkbox], input[type=radio]");
    const checked = element.closest("main") && !element.closest(".discover") && !noText;
    if (checked && !allowed.includes(style.color)) faults.push(`${name}: colour ${style.color}`);
  }
  return faults;
}
