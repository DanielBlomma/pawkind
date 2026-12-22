export const square = /M(\d+) (\d+)h1v1h-1z/g;
const scale = 4;

/** Paints a black box of modules in an RGB picture (3 bytes for each pixel, no alpha). */
function paint(data: Uint8Array, width: number, [x, y, w, h]: number[]) {
  for (let row = y * scale; row < (y + h) * scale; row++) data.fill(0, (row * width + x * scale) * 3, (row * width + (x + w) * scale) * 3);
}

/** The picture of the rendered svg: a black square for each square of its path, and the logo box all black. */
export function pictureOf(svg: SVGSVGElement) {
  const width = Number(svg.getAttribute("viewBox")!.split(" ")[2]) * scale;
  const data = new Uint8Array(width * width * 3).fill(255);
  for (const [, x, y] of svg.querySelector("path")!.getAttribute("d")!.matchAll(square)) paint(data, width, [+x, +y, 1, 1]);
  const logo = svg.querySelector("svg")!;
  paint(data, width, ["x", "y", "width", "height"].map((name) => Number(logo.getAttribute(name))));
  return { width, height: width, data };
}
