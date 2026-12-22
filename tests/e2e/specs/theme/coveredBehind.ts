/**
 * In the page, with 4 PNG pictures (the part black, white, transparent; the svg with no contents): at each pixel that
 * the part paints, the measured background is the solid colour of the third picture (a soft edge is not solid). The
 * listed background is css where the third and the fourth are the same: the HTML or the svg itself is behind.
 * Known limit (B-79): a solid background of one pixel width under the paint is not a colour, as a soft edge.
 */
export async function coveredBehind({ pictures, css }: { pictures: string[]; css: string }) {
  const pixels = async (png: string) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height);
  };
  const [{ data: black }, { data: white }, { data: clear, width }, { data: empty }] = await Promise.all(pictures.map(pixels));
  const same = (one: Uint8ClampedArray, i: number, two: Uint8ClampedArray, j: number) =>
    one[i] === two[j] && one[i + 1] === two[j + 1] && one[i + 2] === two[j + 2];
  const solid = (i: number) => {
    const x = (i / 4) % width;
    const steps = [x > 0 ? -4 : 0, x < width - 1 ? 4 : 0, i >= 4 * width ? -4 * width : 0, i + 4 * width < clear.length ? 4 * width : 0];
    for (const step of steps) if (!same(clear, i, clear, i + step)) return false;
    return true;
  };
  const found = new Map<string, { listed: string; measured: string }>();
  for (let i = 0; i < black.length; i += 4) {
    if (same(black, i, white, i) || !solid(i)) continue;
    const measured = `rgb(${clear[i]}, ${clear[i + 1]}, ${clear[i + 2]})`;
    const listed = same(clear, i, empty, i) ? css : measured;
    found.set(`${listed} ${measured}`, { listed, measured });
  }
  return [...found.values()];
}
