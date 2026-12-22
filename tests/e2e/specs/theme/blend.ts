/** The colour that the browser paints: the foreground (#RRGGBB) with an opacity over the background (#RRGGBB). */
export function blend(foreground: string, background: string, opacity = 1) {
  const channel = (colour: string, index: number) => parseInt(colour.slice(1 + 2 * index, 3 + 2 * index), 16);
  const mix = [0, 1, 2].map((index) => Math.round(opacity * channel(foreground, index) + (1 - opacity) * channel(background, index)));
  return `#${mix.map((value) => value.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}
