/**
 * In the browser: the visible parts of the header (paw, PawKind, four links, EN, BM, Donate pill), each with its name,
 * box and faults: it does not show, it is outside the header or the window, or a container (also its own box) cuts
 * it. A link part is its text, not its 44 px target.
 */
export function headerParts() {
  const header = document.querySelector("header")!;
  const textOf = (link: Element): [string, Element, DOMRect] => {
    const range = document.createRange();
    range.selectNodeContents(link.firstChild!);
    return [link.firstChild!.textContent!.trim(), link, range.getBoundingClientRect()];
  };
  const partOf = (name: string, part: Element): [string, Element, DOMRect] => [name, part, part.getBoundingClientRect()];
  const pill = header.querySelector(".shell-donate-pill")!;
  const parts = [
    partOf("paw", header.querySelector(".shell-paw")!),
    partOf("PawKind", header.querySelector(".shell-brand-name")!),
    ...[...header.querySelectorAll(".shell-list > li > a:not(.shell-donate), .shell-language a")].map(textOf),
    partOf(pill.textContent!, pill),
  ];
  const area = header.getBoundingClientRect();
  return parts.map(([name, element, box]) => {
    const faults = [];
    if (box.width < 1 || box.height < 1 || getComputedStyle(element).visibility !== "visible") faults.push("hidden");
    if (box.left < 0 || box.right > innerWidth || box.top < area.top || box.bottom > area.bottom) faults.push("outside");
    for (let box2: Element | null = element; box2 && box2 !== header; box2 = box2.parentElement) {
      const style = getComputedStyle(box2);
      const cutX = style.overflowX !== "visible" && box2.scrollWidth > box2.clientWidth + 1;
      const cutY = style.overflowY !== "visible" && box2.scrollHeight > box2.clientHeight + 1;
      if (cutX || cutY) faults.push(`cut by ${box2.tagName} ${box2.className}`);
    }
    return { name, box: { left: box.left, right: box.right, top: box.top, bottom: box.bottom }, faults };
  });
}
