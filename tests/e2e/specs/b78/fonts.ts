/**
 * In the browser: each font fault (B-78). Headings use Outfit and the small labels (also in a heading) JetBrains Mono (Inter on Discover
 * and on a page with the cream look (pk-page), as in the artifact). The other text of main uses Inter; Discover has its own artifact fonts. A checkbox and a radio
 * show no text. Each font that a visible element uses is loaded.
 */
export function fontFaults() {
  const labels = ".demo-label, .campaign-label, .shelter-status, .moderation-type, .moderation-mark";
  const all = ["Inter", "Outfit", "JetBrains Mono"];
  const expected = (element: Element) => {
    const discover = element.closest(".discover");
    if (element.closest(labels)) return discover || element.closest(".pk-page") ? ["Inter"] : ["JetBrains Mono"];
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
