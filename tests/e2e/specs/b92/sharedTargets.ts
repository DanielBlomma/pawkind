/** In the browser: each two header or footer links whose boxes share an area. */
export function sharedTargets() {
  const boxes = [...document.querySelectorAll("header a, footer a")].map((link) => ({
    name: link.textContent,
    box: link.getBoundingClientRect(),
  }));
  const shared = (a: (typeof boxes)[number], b: (typeof boxes)[number]) =>
    Math.min(a.box.right, b.box.right) > Math.max(a.box.left, b.box.left) &&
    Math.min(a.box.bottom, b.box.bottom) > Math.max(a.box.top, b.box.top);
  return boxes.flatMap((a, index) => boxes.slice(index + 1).filter((b) => shared(a, b)).map((b) => `${a.name} | ${b.name}`));
}
