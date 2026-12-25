export type Size = "square" | "vertical";
/** One text of the image: its place (y is the baseline) and its width in px. */
export type Drawn = { text: string; x: number; y: number; width: number; font: string };
export type Made = { result: string; type?: string; bytes?: number[]; drawn: Drawn[] };
