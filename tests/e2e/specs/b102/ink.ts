/**
 * In the browser (no imports): the vertical centre of the ink in each column range of a PNG picture, in CSS px from
 * the top of the picture. A pixel is ink when its colour is far from the colour of the top left pixel.
 */
export async function inkCentres({ png, ranges, scale }: { png: string; ranges: [number, number][]; scale: number }) {
  const picture = new Image();
  picture.src = `data:image/png;base64,${png}`;
  await picture.decode();
  const canvas = document.createElement("canvas");
  canvas.width = picture.naturalWidth;
  canvas.height = picture.naturalHeight;
  const context = canvas.getContext("2d")!;
  context.drawImage(picture, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  const far = (at: number) => [0, 1, 2].reduce((sum, c) => sum + Math.abs(data[at + c] - data[c]), 0) > 96;
  return ranges.map(([left, right]) => {
    const rows: number[] = [];
    for (let y = 0; y < height; y++) {
      for (let x = Math.ceil(left * scale); x < Math.floor(right * scale); x++) {
        if (far((y * width + x) * 4)) {
          rows.push(y);
          break;
        }
      }
    }
    return rows.length ? (rows[0] + rows[rows.length - 1] + 1) / 2 / scale : Number.NaN;
  });
}
