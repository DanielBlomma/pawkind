/** The RGB color at the index of RGBA data. */
export const rgbAt = (data: Uint8ClampedArray, index: number) => [data[index], data[index + 1], data[index + 2]];

/** The distance between the color at the index of RGBA data and an RGB color. */
export const distance = (data: Uint8ClampedArray, index: number, rgb: number[]) =>
  Math.hypot(data[index] - rgb[0], data[index + 1] - rgb[1], data[index + 2] - rgb[2]);

/** The RGB color of a fill such as #f4e3c1. */
export const rgbOf = (fill: string) => [1, 3, 5].map((start) => parseInt(fill.slice(start, start + 2), 16));
