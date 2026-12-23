import type { Look } from "./compare";

/**
 * In the browser: the look of each visible element under the root that has its own text, and of each primary
 * button and status box. The kind tells which Discover element it must match: label, mono-label, heading, button, control,
 * status-box, status, link or text.
 */
export function looks(root: string): Look[] {
  const kindOf = (element: Element) => {
    if (element.closest(".demo-label, .campaign-label")) return "label";
    if (element.closest(".shelter-status, .moderation-type, .moderation-mark")) return "mono-label";
    if (element.closest("h1, h2, h3, h4")) return "heading";
    if (element.matches(".pk-button--primary:not(:disabled)")) return "button";
    if (element.closest("button, .pk-button, [disabled], [aria-disabled=true]")) return "control";
    if (element.matches(".pk-status")) return "status-box";
    if (element.closest(".pk-status, [role=alert], [role=status]")) return "status";
    if (element.closest("a")) return "link";
    return "text";
  };
  const ownText = (element: Element) =>
    [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  const rows: Look[] = [];
  for (const element of document.querySelectorAll(`${root} *`)) {
    const boxed = element.matches(".pk-button--primary, .pk-status");
    if (!element.checkVisibility() || !(ownText(element) || boxed)) continue;
    const style = getComputedStyle(element);
    const font = style.fontFamily.split(",")[0].replace(/"/g, "").trim();
    const name = `${element.tagName}.${element.className} "${element.textContent?.trim().slice(0, 30)}"`;
    const variant = element.closest(".pk-status")?.className.match(/pk-status--(\w+)/)?.[1] ?? "";
    const colours = { color: style.color, background: style.backgroundColor, border: style.borderTopColor };
    rows.push({ name, kind: kindOf(element), variant, font, ...colours });
  }
  return rows;
}
