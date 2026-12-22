/**
 * In the page, after decodePictures (page as it is; part black, white, transparent; svg with no contents). A pixel is
 * painted where the black or the white part changes the transparent picture (B-127: a filter can make them the same).
 * Measured is the solid colour of the transparent picture. Listed is css where the svg with no contents is the same
 * (the HTML is behind). Painted is the page as it is at the strongest pixels of each background, also with a filter.
 * Known limit (B-79): a solid background 1 px wide is not a colour, as a soft edge.
 */
export function coveredBehind(css: string) {
  const { pkPictures, pkSolid } = window as unknown as { pkPictures: ImageData[]; pkSolid: Uint8Array };
  const [real, black, white, clear, empty] = pkPictures.map((picture) => picture.data);
  const same = (one: Uint8ClampedArray, two: Uint8ClampedArray, i: number) =>
    one[i] === two[i] && one[i + 1] === two[i + 1] && one[i + 2] === two[i + 2];
  const rgb = (value: ArrayLike<number>, i = 0) => `rgb(${value[i]}, ${value[i + 1]}, ${value[i + 2]})`;
  const best = new Map<string, number>();
  const found = new Map<string, Record<"listed" | "measured" | "painted" | "behind", string> & { change: number }>();
  for (let i = 0; i < black.length; i += 4) {
    if ((same(black, clear, i) && same(white, clear, i)) || !pkSolid[i / 4]) continue;
    const measured = rgb(clear, i);
    const listed = same(clear, empty, i) ? css : measured;
    let change = 0;
    for (let c = 0; c < 3; c++) change += Math.abs(black[i + c] - clear[i + c]) + Math.abs(white[i + c] - clear[i + c]);
    const behind = `${listed} ${measured}`;
    if (change < (best.get(behind) ?? 0)) continue;
    best.set(behind, change);
    const painted = rgb(real, i);
    found.set(`${behind} ${painted}`, { listed, measured, painted, behind, change });
  }
  return [...found.values()].filter((pair) => pair.change === best.get(pair.behind));
}
