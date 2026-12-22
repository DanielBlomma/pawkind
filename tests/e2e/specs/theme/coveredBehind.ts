/**
 * In the page: the solid colours of the third picture at the pixels where the first two pictures (the part in black and
 * in white) differ most, that is, where the part covers the pixel most. A colour is solid at a pixel when its four
 * neighbours have the same colour, so the soft edge of a shape behind is not a colour. Each picture is base64 PNG.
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
    for (const step of [4, -4, 4 * width, -4 * width]) for (let c = 0; c < 3; c++) if (clear[i + step + c] !== clear[i + c]) return false;
    return true;
  };
  let most = 1;
  let colours = new Set<string>();
  for (let i = 0; i < black.length; i += 4) {
    const difference = white[i] - black[i] + white[i + 1] - black[i + 1] + white[i + 2] - black[i + 2];
    if (difference > most) [most, colours] = [difference, new Set()];
    if (difference === most && solid(i)) colours.add(`rgb(${clear[i]}, ${clear[i + 1]}, ${clear[i + 2]})`);
  }
  return [...colours];
}
