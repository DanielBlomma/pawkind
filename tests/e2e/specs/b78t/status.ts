import type { Look, Reference } from "./compare";

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;

/** The status colour: the Discover text green for info, else the design token of the variant. */
export const statusColour = (row: Look, ref: Reference) => (ref.tokens[row.variant] ? rgb(ref.tokens[row.variant]) : ref.textColor);
