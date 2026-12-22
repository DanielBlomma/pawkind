/**
 * In the browser: each point of a header or footer link target that another part covers. The points are the middle
 * and 1 CSS px inside each edge of the target. A covered point does not open the link when the user taps it.
 */
export function coveredPoints() {
  const covered: string[] = [];
  for (const link of document.querySelectorAll("header a, footer a")) {
    link.scrollIntoView({ block: "center", behavior: "instant" });
    const box = link.getBoundingClientRect();
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const points = { middle: [x, y], left: [box.left + 1, y], right: [box.right - 1, y], top: [x, box.top + 1], bottom: [x, box.bottom - 1] };
    for (const [side, [px, py]] of Object.entries(points)) {
      const hit = document.elementFromPoint(px, py);
      if (!hit || !link.contains(hit)) covered.push(`${link.textContent!.trim()} ${side}: ${hit?.tagName} ${hit?.className}`);
    }
  }
  return covered;
}

/** Memory #3136: Daniel accepts that the BM li covers the right edge of the EN target. Only that point is accepted. */
export const notAccepted = (points: string[]) => points.filter((point) => point !== "EN English right: LI ");
