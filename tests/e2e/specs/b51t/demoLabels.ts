/** In the browser: each demo picture without its own visible Demo label (B-131). */
export function demoLabelFaults() {
  const cut = (box: DOMRect, el: Element | null): boolean => {
    if (!el) return false;
    const { overflowX, overflowY } = getComputedStyle(el);
    const { left, top } = el.getBoundingClientRect();
    const [x, y] = [left + el.clientLeft - 1, top + el.clientTop - 1];
    const outX = overflowX !== "visible" && (box.left < x || box.right > x + el.clientWidth + 2);
    const outY = overflowY !== "visible" && (box.top < y || box.bottom > y + el.clientHeight + 2);
    return outX || outY || cut(box, el.parentElement);
  };
  const labelOf = (img: Element) => {
    const above = img.closest(".pk-card")?.previousElementSibling;
    if (img.matches(".campaign-image")) return above?.matches(".demo-label") ? above : null;
    return img.closest(".card-photo")?.querySelector(":scope > .card-labels > .demo-label");
  };
  const shown = (label: Element) => {
    const walk = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    let text = "";
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const range = new Range();
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      const el = node.parentElement;
      const seen = el?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      if (seen && box.width && box.height && !cut(box, el)) text += node.textContent;
    }
    return text.trim();
  };
  const faults: string[] = [];
  for (const img of document.body.querySelectorAll("img")) {
    const box = img.getBoundingClientRect();
    const name = img.getAttribute("src")?.slice(0, 60) ?? "";
    if ((box.width <= 1 && box.height <= 1) || !/^\/(demo|photos)\//.test(name)) continue;
    const label = labelOf(img);
    if (!label || shown(label) !== "Demo" || label.getBoundingClientRect().height < 1) faults.push(`${name} has no visible Demo label`);
  }
  return faults;
}
