/** In the browser: each element and each loaded font face that names the old font (B-78 criterion 1). */
export function oldFontUses() {
  const old = /plus\s*jakarta/i;
  const elements = [...document.querySelectorAll("*")].filter((element) => old.test(getComputedStyle(element).fontFamily));
  const faces = [...document.fonts].filter((face) => old.test(face.family));
  return [...elements.map((element) => element.tagName), ...faces.map((face) => face.family)];
}
