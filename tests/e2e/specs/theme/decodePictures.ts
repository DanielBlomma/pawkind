/**
 * In the page: decodes the base64 PNG pictures into window.pkPictures (RGBA ImageData), for coveredBehind. pkSolid
 * marks each pixel of the third picture whose neighbours in the picture have the same colour (a soft edge is not solid).
 */
export async function decodePictures(pictures: string[]) {
  const decode = async (png: string) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height);
  };
  const decoded = await Promise.all(pictures.map(decode));
  const { data: clear, width } = decoded[2];
  const solid = (i: number) => {
    const x = (i / 4) % width;
    const steps = [x > 0 ? -4 : 0, x < width - 1 ? 4 : 0, i >= 4 * width ? -4 * width : 0, i + 4 * width < clear.length ? 4 * width : 0];
    for (const step of steps) for (let c = 0; c < 3; c++) if (clear[i + step + c] !== clear[i + c]) return false;
    return true;
  };
  const mask = new Uint8Array(clear.length / 4);
  for (let i = 0; i < clear.length; i += 4) mask[i / 4] = solid(i) ? 1 : 0;
  Object.assign(window, { pkPictures: decoded, pkSolid: mask });
}
