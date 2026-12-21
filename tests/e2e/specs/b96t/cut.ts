/** The focus ring of the focused element is cut by the window or by an element that clips its content (in the page). */
export function ringCut() {
  const e = document.activeElement as HTMLElement;
  const style = getComputedStyle(e);
  const out = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset) || 0);
  const box = e.getBoundingClientRect();
  const r = { left: box.left - out, right: box.right + out, top: box.top - out, bottom: box.bottom + out };
  const clips = [{ left: 0, top: 0, right: document.documentElement.clientWidth, bottom: innerHeight }];
  for (let a = e.parentElement; a; a = a.parentElement) {
    const s = getComputedStyle(a);
    if (s.overflowX !== "visible" || s.overflowY !== "visible") clips.push(a.getBoundingClientRect());
  }
  return clips.some((c) => r.left < c.left - 0.5 || r.right > c.right + 0.5 || r.top < c.top - 0.5 || r.bottom > c.bottom + 0.5);
}
