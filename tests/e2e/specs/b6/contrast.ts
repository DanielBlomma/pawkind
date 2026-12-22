/** The red, green, blue (0 to 255) and alpha (0 to 1) of a computed CSS colour. Another colour format fails. */
function rgba(value: string) {
  if (!/^rgba?\(/.test(value)) throw new Error(`not an rgb() colour: ${value}`);
  const [r, g, b, a = 1] = (value.match(/[\d.]+/g) ?? []).map(Number);
  return [r, g, b, a];
}

/** The colour that a user sees: each colour with its alpha over the colours below it. The last one is the bottom. */
function seen(colours: string[]) {
  return colours.reduceRight((below, colour) => {
    const [r, g, b, a] = rgba(colour);
    return [r, g, b].map((c, i) => a * c + (1 - a) * below[i]);
  }, [255, 255, 255]);
}

function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast of the outline against the backgrounds behind it (nearest first), with alpha and not rounded. */
export function outlineContrast(outline: string, backgrounds: string[]) {
  const a = luminance(seen([outline, ...backgrounds]));
  const b = luminance(seen(backgrounds));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
