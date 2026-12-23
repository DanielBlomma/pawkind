import type { discoverReference } from "./reference";

/** The look of one element: its kind, the status variant, its first font family and its colours. */
export type Look = { name: string; kind: string; variant: string; font: string; color: string; background: string; border: string };

export type Reference = ReturnType<typeof discoverReference>;

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;

/** The status colour: the Discover text green for info, else the design token of the variant. */
const statusColour = (row: Look, ref: Reference) => (ref.tokens[row.variant] ? rgb(ref.tokens[row.variant]) : ref.textColor);

/** The rule of each kind: the values of the same element type on Discover (B-78 criterion 2). */
function rules(ref: Reference): Record<string, (row: Look) => boolean> {
  return {
    label: (row) => row.font === ref.labelFont && row.font === ref.demoLabelFont,
    "mono-label": (row) => row.font === ref.monoFont,
    heading: (row) => row.font === ref.headingFont && row.color === ref.headingColor,
    button: (row) => row.font === ref.textFont && row.background === ref.buttonBackground,
    control: (row) => row.font === ref.textFont,
    "status-box": (row) => row.font === ref.textFont && row.color === ref.textColor && row.border === statusColour(row, ref),
    status: (row) => row.font === ref.textFont && [ref.textColor, ref.mutedColor, statusColour(row, ref)].includes(row.color),
    link: (row) => row.font === ref.textFont && row.color === ref.linkColor,
    text: (row) => row.font === ref.textFont && [ref.textColor, ref.mutedColor].includes(row.color),
  };
}

/** Each element that does not have the look of the same element type on Discover. */
export function differences(rows: Look[], ref: Reference) {
  const rule = rules(ref);
  return rows.filter((row) => !rule[row.kind](row)).map((row) => `${row.kind} ${row.name}: ${row.font} ${row.color} ${row.background}`);
}
