import encodeQR from "qr";

/**
 * The modules of the QR code of the text (true is dark), with the quiet zone of 4 modules of the QR standard.
 * The level H error correction lets the code read back with the logo in the middle (#3148).
 */
export const qrModules = (text: string): boolean[][] => encodeQR(text, "raw", { border: 4, ecc: "high" });

/** The light square in the middle for the logo: its first module and its side, in modules. */
export function logoHole(size: number) {
  const side = 9;
  return { start: (size - side) / 2, side };
}

/** One svg path with a 1x1 square for each dark module outside the logo hole. */
export function qrPath(modules: boolean[][]): string {
  const { start, side } = logoHole(modules.length);
  const inHole = (n: number) => n >= start && n < start + side;
  const squares = modules.flatMap((row, y) => row.map((dark, x) => (dark && !(inHole(x) && inHole(y)) ? `M${x} ${y}h1v1h-1z` : "")));
  return squares.join("");
}
