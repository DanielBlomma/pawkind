/** The words of the headings that do not fit on one line of their heading, in the browser. */
export function tooWideWords(headings: Element[]) {
  return headings.flatMap((heading) =>
    (heading.textContent ?? "").split(/\s+/).filter((word) => {
      const probe = document.createElement("span");
      probe.style.whiteSpace = "nowrap";
      probe.textContent = word;
      heading.append(probe);
      const tooWide = probe.getBoundingClientRect().width > heading.clientWidth + 0.5;
      probe.remove();
      return tooWide;
    }),
  );
}
