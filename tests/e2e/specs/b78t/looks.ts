/** The look of one text element: its kind, its first font family, its text colour and its background colour. */
export type Look = { name: string; kind: string; font: string; color: string; background: string };

/**
 * In the browser: the look of each visible element under the root that has its own text, and of each primary
 * button. The kind tells which Discover element it must match: label, mono-label, heading, button, control,
 * status, link or text.
 */
export function looks(root: string): Look[] {
  const kindOf = (element: Element) => {
    if (element.closest(".demo-label, .campaign-label")) return "label";
    if (element.closest(".shelter-status, .moderation-type, .moderation-mark")) return "mono-label";
    if (element.closest("h1, h2, h3, h4")) return "heading";
    if (element.matches(".pk-button--primary")) return "button";
    if (element.closest("button, .pk-button, [disabled], [aria-disabled=true]")) return "control";
    if (element.closest(".pk-status, [role=alert], [role=status]")) return "status";
    if (element.closest("a")) return "link";
    return "text";
  };
  const ownText = (element: Element) =>
    [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  const rows: Look[] = [];
  for (const element of document.querySelectorAll(`${root} *`)) {
    const primary = element.matches(".pk-button--primary");
    if (!element.checkVisibility() || !(ownText(element) || primary)) continue;
    const style = getComputedStyle(element);
    const font = style.fontFamily.split(",")[0].replace(/"/g, "").trim();
    const name = `${element.tagName}.${element.className} "${element.textContent?.trim().slice(0, 30)}"`;
    rows.push({ name, kind: kindOf(element), font, color: style.color, background: style.backgroundColor });
  }
  return rows;
}
