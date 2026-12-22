/**
 * In the browser: the text baseline of each page link of the header and of the Donate text, with the top and bottom
 * of its list item, and the size of each header link. The baseline is the top of the text box plus the font ascent.
 */
export function headerLines() {
  const context = document.createElement("canvas").getContext("2d")!;
  const line = (element: Element) => {
    const text = element.firstChild!;
    const style = getComputedStyle(element);
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const range = document.createRange();
    range.selectNodeContents(text);
    const ascent = context.measureText(text.textContent!).fontBoundingBoxAscent;
    const item = element.closest("li")!.getBoundingClientRect();
    const baseline = range.getBoundingClientRect().top + ascent;
    return { name: text.textContent!.trim(), baseline, top: item.top, bottom: item.bottom };
  };
  const links = [...document.querySelectorAll("header .shell-list > li > a:not(.shell-donate)")].map(line);
  const sizes = [...document.querySelectorAll("header a")].map((link) => {
    const { width, height } = link.getBoundingClientRect();
    return { name: link.textContent!.trim(), width, height };
  });
  return { links, donate: line(document.querySelector("header .shell-donate-pill")!), sizes };
}
