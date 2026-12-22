import encodeQR from "qr";

/** The modules of the QR code of the text (true is dark), with the quiet zone of 4 modules of the QR standard. */
export const qrModules = (text: string): boolean[][] => encodeQR(text, "raw", { border: 4 });

/** One svg path with a 1x1 square for each dark module. */
export function qrPath(modules: boolean[][]): string {
  const squares = modules.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")));
  return squares.join("");
}
