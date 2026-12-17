/**
 * K5: runs in the page. The side scroll, the elements outside the page, the controls in main that are smaller
 * than 44x44 CSS px, and each heading word that is wider than its heading (it breaks inside the word).
 */
export function pageLayout(selector: string) {
  const width = document.documentElement.clientWidth;
  const outside = [...document.body.querySelectorAll("*")].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && (r.left < -0.5 || r.right > width + 0.5);
  });
  const small = [...document.querySelectorAll(`main :is(${selector})`)].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width < 44 || r.height < 44;
  });
  const broken = [...document.querySelectorAll("h1, h2")].flatMap((h) =>
    (h.textContent ?? "").split(/\s+/).filter((word) => {
      const probe = Object.assign(document.createElement("span"), { textContent: word });
      probe.style.whiteSpace = "nowrap";
      h.append(probe);
      const tooWide = probe.getBoundingClientRect().width > h.clientWidth + 0.5;
      probe.remove();
      return tooWide;
    }),
  );
  const html = (e: Element) => e.outerHTML.slice(0, 80);
  return { scroll: document.documentElement.scrollWidth - width, outside: outside.map(html), small: small.map(html), broken };
}
