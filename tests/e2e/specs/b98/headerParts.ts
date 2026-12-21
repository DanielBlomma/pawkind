/**
 * In the browser: the visible parts of the header (paw, PawKind, four links, EN, BM, Donate pill), each with its name,
 * box, visibility and the containers (also its own box) that cut it, and the boxes of the header and the window.
 * A link part is its text, not its 44 px target.
 */
export function headerParts() {
  const header = document.querySelector("header")!;
  const textOf = (link: Element): [string, Element, DOMRect] => {
    const range = document.createRange();
    range.selectNodeContents(link.firstChild!);
    return [link.firstChild!.textContent!.trim(), link, range.getBoundingClientRect()];
  };
  const partOf = (part: Element, name = part.textContent!): [string, Element, DOMRect] => [name, part, part.getBoundingClientRect()];
  const plain = ({ left, right, top, bottom }: DOMRect) => ({ left, right, top, bottom });
  const parts = [
    partOf(header.querySelector(".shell-paw")!, "paw"),
    partOf(header.querySelector(".shell-brand-name")!),
    ...[...header.querySelectorAll(".shell-list > li > a:not(.shell-donate), .shell-language a")].map(textOf),
    partOf(header.querySelector(".shell-donate-pill")!),
  ];
  return {
    areas: [plain(header.getBoundingClientRect()), plain(new DOMRect(0, 0, innerWidth, innerHeight))],
    parts: parts.map(([name, element, box]) => {
      const cuts = [];
      for (let box2: Element | null = element; box2 && box2 !== header.parentElement; box2 = box2.parentElement) {
        const style = getComputedStyle(box2);
        const cutX = style.overflowX !== "visible" && box2.scrollWidth > box2.clientWidth + 1;
        const cutY = style.overflowY !== "visible" && box2.scrollHeight > box2.clientHeight + 1;
        if (cutX || cutY) cuts.push(`cut by ${box2.tagName} ${box2.className}`);
      }
      const shown = box.width >= 1 && box.height >= 1 && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      return { name, box: plain(box), shown, cuts };
    }),
  };
}
