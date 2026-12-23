/**
 * In the browser: each demo drawing or photo without a visible Demo label. The label is in its card, photo block or
 * main content, or directly above its card, as in the campaign hero (B-131). A label that a parent cuts is not visible.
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
  const faults: string[] = [];
  for (const image of document.body.querySelectorAll("img")) {
    const box = image.getBoundingClientRect();
    const name = image.getAttribute("src")?.slice(0, 60) ?? "";
    if ((box.width <= 1 && box.height <= 1) || !/^\/(demo|photos)\//.test(name)) continue;
    const block = image.closest(".pk-card, .discover-photo, main");
    const above = block?.previousElementSibling;
    const label = block?.querySelector(".demo-label") ?? (above?.matches(".demo-label") ? above : null);
    const seen = label?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    if (!label || !seen || label.getBoundingClientRect().height < 1 || cut(label)) faults.push(`${name} has no visible Demo label`);
  }
  return faults;
}
