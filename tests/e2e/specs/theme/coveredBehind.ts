/**
 * In the page, after decodePictures (part black, white, transparent; svg with no contents). Per painted pixel: measured
 * is the solid colour of picture 3. Listed is css where pictures 3 and 4 are the same (the HTML is behind). Painted is
 * black + (white - black) × colour / 255 at the strongest pixels (sum of absolute changes) of each background.
 * Known limit (B-79): a solid background 1 px wide is not a colour, as a soft edge.
 */
export function coveredBehind({ css, colour }: { css: string; colour: string }) {
  const { pkPictures, pkSolid } = window as unknown as { pkPictures: ImageData[]; pkSolid: Uint8Array };
  const [black, white, clear, empty] = pkPictures.map((picture) => picture.data);
  const same = (one: Uint8ClampedArray, two: Uint8ClampedArray, i: number) =>
    one[i] === two[i] && one[i + 1] === two[i + 1] && one[i + 2] === two[i + 2];
  const rgb = (value: ArrayLike<number>, i = 0) => `rgb(${value[i]}, ${value[i + 1]}, ${value[i + 2]})`;
  const part = colour.match(/\d+/g)!.map(Number);
  const best = new Map<string, number>();
  const found = new Map<string, Record<"listed" | "measured" | "painted" | "behind", string> & { change: number }>();
  for (let i = 0; i < black.length; i += 4) {
    if (same(black, white, i) || !pkSolid[i / 4]) continue;
    const measured = rgb(clear, i);
    const listed = same(clear, empty, i) ? css : measured;
    const change = Math.abs(white[i] - black[i]) + Math.abs(white[i + 1] - black[i + 1]) + Math.abs(white[i + 2] - black[i + 2]);
    const behind = `${listed} ${measured}`;
    if (change < (best.get(behind) ?? 0)) continue;
    best.set(behind, change);
    const painted = rgb(part.map((value, c) => Math.round(black[i + c] + ((white[i + c] - black[i + c]) * value) / 255)));
    found.set(`${behind} ${painted}`, { listed, measured, painted, behind, change });
  }
  return [...found.values()].filter((pair) => pair.change === best.get(pair.behind));
}
