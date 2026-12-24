/**
 * In the browser: each demo picture without its own visible Demo label. A card photo has the label in its card-labels,
 * the campaign hero image directly above its card (B-131). The visible text of the label must be Demo. A label of
 * another photo or that a parent cuts does not count.
 */
export function demoLabelFaults() {
  const cut = (element: Element) => {
    const box = element.getBoundingClientRect();
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflow === "visible") continue;
      const clip = parent.getBoundingClientRect();
      if (box.left < clip.left - 0.5 || box.right > clip.right + 0.5 || box.top < clip.top - 0.5 || box.bottom > clip.bottom + 0.5) return true;
    }
    return false;
  };
  const labelOf = (image: Element) => {
    const above = image.closest(".pk-card")?.previousElementSibling;
    if (image.matches(".campaign-image")) return above?.matches(".demo-label") ? above : null;
    return image.closest(".card-photo")?.querySelector(":scope > .card-labels > .demo-label");
  };
  const shownText = (label: Element) => {
    const nodes = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    let text = "";
    for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
      if (node.parentElement?.checkVisibility({ opacityProperty: true, visibilityProperty: true })) text += node.textContent;
    }
    return text.trim();
  };
  const faults: string[] = [];
  for (const image of document.body.querySelectorAll("img")) {
    const box = image.getBoundingClientRect();
    const name = image.getAttribute("src")?.slice(0, 60) ?? "";
    if ((box.width <= 1 && box.height <= 1) || !/^\/(demo|photos)\//.test(name)) continue;
    const label = labelOf(image);
    if (!label || shownText(label) !== "Demo" || label.getBoundingClientRect().height < 1 || cut(label)) faults.push(`${name} has no visible Demo label`);
  }
  return faults;
}
