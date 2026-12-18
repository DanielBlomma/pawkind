/**
 * In the browser: each pair of visible parts that overlap. A part is a line of a text node, a control or an image.
 * A part inside the other part (a label and its control, the text of a button) does not count.
 */
export function overlaps() {
  type Part = { node: Node; rect: DOMRect; name: string };
  const parts: Part[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim() || node.parentElement?.closest("select, script, style, noscript")) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) parts.push({ node, rect, name: `"${node.textContent.trim().slice(0, 40)}"` });
  }
  for (const element of document.body.querySelectorAll("a, button, input, select, textarea, img, svg")) {
    parts.push({ node: element, rect: element.getBoundingClientRect(), name: element.outerHTML.slice(0, 60) });
  }
  const shown = parts.filter(({ rect }) => rect.width > 1 && rect.height > 1 && rect.bottom + scrollY > 0);
  const found: string[] = [];
  for (const [index, a] of shown.entries()) {
    for (const b of shown.slice(index + 1)) {
      if (a.node === b.node || a.node.contains(b.node) || b.node.contains(a.node)) continue;
      const labels = [a.node, b.node].map((node) => (node instanceof HTMLInputElement ? [...(node.labels ?? [])] : []));
      if (labels[0].some((label) => label.contains(b.node)) || labels[1].some((label) => label.contains(a.node))) continue;
      const x = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
      const y = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
      if (x > 2 && y > Math.max(2, Math.min(a.rect.height, b.rect.height) / 4)) found.push(`${a.name} and ${b.name}`);
    }
  }
  return found;
}
