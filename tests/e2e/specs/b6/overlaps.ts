/** The overlaps of the text and the controls, in the browser. */
export function findOverlaps() {
  // The boxes that a user reads or uses: each line of text and each control. The skip link without focus is
  // above the page, the text of a select is in the select box, and visually hidden text is for screen readers only.
  // A backdrop SVG (the Discover map, B-75) is under its controls on purpose.
  const boxes: { owner: Element; rect: DOMRect; text: string }[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim() || node.parentElement?.closest("select, script, style, .pk-visually-hidden, [data-pk-backdrop]")) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (rect.width > 0 && rect.bottom + scrollY > 0) boxes.push({ owner: node.parentElement!, rect, text: node.textContent.trim().slice(0, 30) });
    }
  }
  for (const control of document.querySelectorAll("input, select, textarea, button, img, svg:not([data-pk-backdrop])")) {
    const rect = control.getBoundingClientRect();
    if (rect.width > 0 && rect.bottom + scrollY > 0) boxes.push({ owner: control, rect, text: control.outerHTML.slice(0, 30) });
  }
  const overlaps: string[] = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const [a, b] = [boxes[i], boxes[j]];
      if (a.owner === b.owner || a.owner.contains(b.owner) || b.owner.contains(a.owner)) continue;
      const x = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
      const y = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
      if (x > 1 && y > 1) overlaps.push(`${a.text} | ${b.text}`);
    }
  }
  return overlaps;
}
