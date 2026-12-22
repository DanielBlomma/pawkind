/** The free modules around the code. A reader needs 4 (the QR standard). */
export const quietZone = 4;

/**
 * The modules of the QR code of the text: true is a dark module.
 * NOT DONE: this waits for Daniel's choice of a QR library or own code. Until then it gives an empty 21x21 grid.
 */
export function qrModules(text: string): boolean[][] {
  void text;
  return Array.from({ length: 21 }, () => Array<boolean>(21).fill(false));
}

/** One svg path with a 1x1 square for each dark module, moved by the quiet zone. */
export function qrPath(modules: boolean[][]): string {
  const squares = modules.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + quietZone} ${y + quietZone}h1v1h-1z` : "")));
  return squares.join("");
}
