import { clipEdges } from "./clipEdges";
import { shownText } from "./shownText";
import { visiblePart } from "./visiblePart";

/**
 * In the browser: each demo picture without its own visible Demo label. A card photo has the label in its card-labels,
 * the campaign hero image directly above its card (B-131). The visible text of the label must be Demo. A label of
 * another photo does not count. The helpers come in as arguments, because the browser gets only this source.
 */
function faults(shown: typeof shownText, part: typeof visiblePart, edges: typeof clipEdges) {
  const labelOf = (image: Element) => {
    const above = image.closest(".pk-card")?.previousElementSibling;
    if (image.matches(".campaign-image")) return above?.matches(".demo-label") ? above : null;
    return image.closest(".card-photo")?.querySelector(":scope > .card-labels > .demo-label");
  };
  const found: string[] = [];
  for (const image of document.body.querySelectorAll("img")) {
    const box = image.getBoundingClientRect();
    const name = image.getAttribute("src")?.slice(0, 60) ?? "";
    if ((box.width <= 1 && box.height <= 1) || !/^\/(demo|photos)\//.test(name)) continue;
    const label = labelOf(image);
    if (!label || shown(label, part, edges) !== "Demo" || label.getBoundingClientRect().height < 1) found.push(`${name} has no visible Demo label`);
  }
  return found;
}

/** The browser expression for page.evaluate: the list of faults of demo pictures. */
export const demoLabelFaults = `(${faults})(${shownText}, ${visiblePart}, ${clipEdges})`;
