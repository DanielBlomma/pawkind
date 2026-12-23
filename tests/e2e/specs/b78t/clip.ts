/** In the browser: each parent of the element with exactly this text that clips it (overflow not visible, smaller box). */
export function clippers(text: string) {
  const element = [...document.querySelectorAll("main *")].find((node) => node.textContent === text);
  if (!element) return ["not found"];
  const box = element.getBoundingClientRect();
  const found: string[] = [];
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const style = getComputedStyle(parent);
    if (style.overflowX === "visible" && style.overflowY === "visible") continue;
    const outer = parent.getBoundingClientRect();
    const inside = box.top >= outer.top && box.bottom <= outer.bottom && box.left >= outer.left && box.right <= outer.right;
    if (!inside) found.push(`${parent.tagName}.${parent.className}`);
  }
  return found;
}
