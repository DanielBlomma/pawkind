/** In the browser: each visible text that is not fully inside the page width. */
export function textOutsideOfPage() {
  const width = document.documentElement.clientWidth;
  const outside: string[] = [];
  // A visually hidden text for a screen reader: a box of 1x1 px or less, overflow hidden and a zero clip.
  const hidden = (element: Element) => {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return box.width <= 1 && box.height <= 1 && style.overflow === "hidden" && /^rect\(0px,? 0px,? 0px,? 0px\)$/.test(style.clip);
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement && hidden(node.parentElement)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((rect) => rect.width > 1 && rect.height > 1);
    if (rects.some((rect) => rect.left < -0.5 || rect.right > width + 0.5)) outside.push(node.textContent!.trim().slice(0, 60));
  }
  return outside;
}
