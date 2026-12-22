/**
 * In the page: the solid colours of the third picture at each pixel that the part paints, that is, where the first two
 * pictures (the part in black and in white) differ. A colour is solid at a pixel when its neighbours in the picture
 * have the same colour, so the soft edge of a shape behind is not a colour. Each picture is base64 PNG.
 * Known limit (B-79): a solid background of one pixel width under the paint is not a colour, as a soft edge.
 */
export async function coveredBehind(pictures: string[]) {
  const pixels = async (png: string) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height);
  };
  const [{ data: black }, { data: white }, { data: clear, width }] = await Promise.all(pictures.map(pixels));
  const solid = (i: number) => {
    const x = (i / 4) % width;
    const steps = [x > 0 ? -4 : 0, x < width - 1 ? 4 : 0, i >= 4 * width ? -4 * width : 0, i + 4 * width < clear.length ? 4 * width : 0];
    for (const step of steps) for (let c = 0; c < 3; c++) if (clear[i + step + c] !== clear[i + c]) return false;
    return true;
  };
  const colours = new Set<string>();
  for (let i = 0; i < black.length; i += 4) {
    const painted = white[i] !== black[i] || white[i + 1] !== black[i + 1] || white[i + 2] !== black[i + 2];
    if (painted && solid(i)) colours.add(`rgb(${clear[i]}, ${clear[i + 1]}, ${clear[i + 2]})`);
  }
  return [...colours];
}
