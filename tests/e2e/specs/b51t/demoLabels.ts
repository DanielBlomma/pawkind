/**
 * In the browser: each demo drawing or photo without its own visible Demo label. A card photo has the label in its
 * card-labels. The campaign hero image has the label directly above its card (B-131). A label of another photo, a
 * hidden label, a label without the text Demo and a label that a parent cuts do not count.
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
  const faults: string[] = [];
  for (const image of document.body.querySelectorAll("img")) {
    const box = image.getBoundingClientRect();
    const name = image.getAttribute("src")?.slice(0, 60) ?? "";
    if ((box.width <= 1 && box.height <= 1) || !/^\/(demo|photos)\//.test(name)) continue;
    const label = labelOf(image);
    const seen = label?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const demo = label instanceof HTMLElement && label.innerText.trim() === "Demo";
    if (!label || !seen || !demo || label.getBoundingClientRect().height < 1 || cut(label)) faults.push(`${name} has no visible Demo label`);
  }
  return faults;
}
