/**
 * In the browser: each font fault (B-78). Headings use Outfit. The Demo and campaign labels use Inter on each page, as on
 * Discover; the other small labels (also in a heading) use JetBrains Mono. The other text of main uses Inter; Discover
 * has its own artifact fonts. A checkbox and a radio show no text. Each font that a visible element uses is loaded.
 */
export function fontFaults() {
  const labels = ".shelter-status, .moderation-type, .moderation-mark";
  const all = ["Inter", "Outfit", "JetBrains Mono"];
  const expected = (element: Element) => {
    // The public shelter page (B-75) is an artifact port (#2748), the same as Discover, so it has the artifact fonts too.
    const discover = element.closest(".discover, .shelter-public");
    if (element.closest(".demo-label, .campaign-label")) return ["Inter"];
    if (element.closest(labels)) return ["JetBrains Mono"];
    if (element.closest("h1, h2, h3, h4")) return ["Outfit"];
    return discover || !element.closest("main") ? all : ["Inter"];
  };
  const faults: string[] = [];
  const used = new Set<string>();
  for (const element of document.body.querySelectorAll("*")) {
    if (!element.checkVisibility() || element.matches("input[type=checkbox], input[type=radio]")) continue;
    const font = getComputedStyle(element).fontFamily.split(",")[0].replace(/"/g, "").trim();
    used.add(font);
    if (!expected(element).includes(font)) faults.push(`${element.tagName}.${element.className}: font ${font}`);
  }
  const loaded = new Set([...document.fonts].filter((face) => face.status === "loaded").map((face) => face.family));
  for (const font of used) if (!loaded.has(font)) faults.push(`${font} is not loaded`);
  return faults;
}
