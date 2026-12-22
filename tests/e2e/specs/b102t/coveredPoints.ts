/**
 * In the browser: each point of a link target (selector) that another part covers. The points are the middle and
 * 1 CSS px inside each edge of the target. A covered point does not open the link when the user taps it. Memory #3136:
 * Daniel accepts only that the header list item of BM covers the right edge of the EN target.
 */
export function coveredPoints(selector: string) {
  const covered: string[] = [];
  const bmItem = document.querySelector('header .shell-language a[hreflang="ms"]')?.closest("li");
  for (const link of document.querySelectorAll(selector)) {
    link.scrollIntoView({ block: "center", behavior: "instant" });
    const box = link.getBoundingClientRect();
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const points = { middle: [x, y], left: [box.left + 1, y], right: [box.right - 1, y], top: [x, box.top + 1], bottom: [x, box.bottom - 1] };
    for (const [side, [px, py]] of Object.entries(points)) {
      const hit = document.elementFromPoint(px, py);
      const accepted = side === "right" && hit === bmItem && link.matches('header .shell-language a[hreflang="en"]');
      if (!accepted && (!hit || !link.contains(hit))) {
        covered.push(`${link.textContent!.trim()} ${side}: ${hit?.tagName} ${hit?.className}`);
      }
    }
  }
  return covered;
}
