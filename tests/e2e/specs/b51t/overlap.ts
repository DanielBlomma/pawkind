/** In the browser: each two visible parts (text lines, controls, images) that overlap, not one in the other. */
export function overlaps() {
  const parts: { node: Node; rect: DOMRect; name: string }[] = [];
  // Visually hidden: 1x1 px or less, overflow hidden and a zero clip.
  const hidden = (element: Element) => {
    const [box, style] = [element.getBoundingClientRect(), getComputedStyle(element)];
    return box.width <= 1 && box.height <= 1 && style.overflow === "hidden" && /^rect\((0px,? ?){4}\)$/.test(style.clip);
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!node.textContent?.trim() || !parent || parent.closest("select, script, style") || hidden(parent)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const name = `"${node.textContent.trim().slice(0, 40)}"`;
    for (const rect of range.getClientRects()) parts.push({ node, rect, name });
  }
  // One box for each line of a link, without the space between the lines.
  for (const node of document.body.querySelectorAll("a, button, input, select, textarea, img, svg")) {
    for (const rect of node.getClientRects()) parts.push({ node, rect, name: node.outerHTML.slice(0, 60) });
  }
  const shown = parts.filter(({ rect: r }) => r.width > 1 && r.height > 1 && r.bottom + scrollY > 0);
  const found: string[] = [];
  for (const [index, a] of shown.entries()) {
    for (const b of shown.slice(index + 1)) {
      if (a.node === b.node || a.node.contains(b.node) || b.node.contains(a.node)) continue;
      const [p, q] = [a.rect, b.rect];
      const x = Math.min(p.right, q.right) - Math.max(p.left, q.left);
      const y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
      if (x > 2 && y > Math.max(2, Math.min(p.height, q.height) / 4)) found.push(`${a.name} and ${b.name}`);
    }
  }
  return found;
}
