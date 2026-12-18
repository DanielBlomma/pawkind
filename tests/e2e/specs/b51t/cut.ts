/**
 * In the browser: the horizontal scroll, and each element that cuts its content (hidden, clip, ellipsis or an inner
 * scroll bar). A visually hidden element (1 px or less) is not visible text, so it does not count.
 */
export function cutContent() {
  const width = document.documentElement.clientWidth;
  const cut = [...document.body.querySelectorAll("*")].filter((element) => {
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    if (box.width <= 1 || box.height <= 1 || element.matches("select, textarea, input")) return false;
    const clips = [style.overflowX, style.overflowY].some((value) => value !== "visible");
    const wide = element.scrollWidth > element.clientWidth + 1;
    const high = element.scrollHeight > element.clientHeight + 1;
    return (clips || style.textOverflow === "ellipsis") && (wide || high);
  });
  return {
    scroll: document.documentElement.scrollWidth - width,
    cut: cut.map((element) => element.outerHTML.slice(0, 100)),
  };
}

/** In the browser: each visible text that is not fully inside the page width. */
export function textOutsideOfPage() {
  const width = document.documentElement.clientWidth;
  const outside: string[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    // A visually hidden text (a box of 1 px, for a screen reader) is not on the screen.
    if ((node.parentElement?.getBoundingClientRect().width ?? 0) <= 1) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((rect) => rect.width > 1 && rect.height > 1);
    if (rects.some((rect) => rect.left < -0.5 || rect.right > width + 0.5)) outside.push(node.textContent!.trim().slice(0, 60));
  }
  return outside;
}
