/** In the browser: the box of the language list and the left and right of the EN and BM texts. */
export function languageBoxes() {
  const list = document.querySelector("header .shell-language ul")!.getBoundingClientRect();
  const texts = [...document.querySelectorAll("header .shell-language a")].map((link) => {
    const range = document.createRange();
    range.selectNodeContents(link.firstChild!);
    const { left, right } = range.getBoundingClientRect();
    return [left - list.left, right - list.left] as [number, number];
  });
  return { list: { x: list.left, y: list.top - 8, width: list.width, height: list.height + 16 }, texts };
}
