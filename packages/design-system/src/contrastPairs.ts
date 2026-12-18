import type { ColorToken } from "./colorTokens";
import type { ContrastKind, ContrastPair, ContrastState } from "./contrastKinds";

const pageSurfaces: ColorToken[] = ["surface", "surfaceRaised"];
const statusTones = ["info", "success", "warning", "danger"] as const;
const statusSurfaces: ColorToken[] = statusTones.map((tone) => `${tone}Surface` as ColorToken);

const pairs = (
  foregrounds: ColorToken[],
  backgrounds: ColorToken[],
  kind: ContrastKind,
  state: ContrastState,
): ContrastPair[] =>
  foregrounds.flatMap((foreground) =>
    backgrounds.map((background) => ({ foreground, background, kind, state })),
  );

/** Each foreground and background pair that the components use. The list applies to each theme. */
export const contrastPairs: ContrastPair[] = [
  // Default state: text, links, accents and control borders on pages, cards, fields.
  ...pairs(["foreground", "foregroundMuted", "link", "accent"], [...pageSurfaces, ...statusSurfaces], "text", "default"),
  ...pairs(["onPrimaryAction"], ["primaryAction"], "text", "default"),
  ...pairs(["primaryAction"], ["surfaceRaised"], "text", "default"), // secondary
  ...pairs(["border", "primaryAction"], pageSurfaces, "ui", "default"),
  // Status messages: the tone colour is the title text, the icon and the border.
  ...statusTones.flatMap((tone) =>
    pairs([tone], [`${tone}Surface` as ColorToken, ...pageSurfaces], "text", "default"),
  ),
  // Focus state: the focus outline sits on each surface that can hold a control.
  ...pairs(["focus"], [...pageSurfaces, ...statusSurfaces], "ui", "focus"),
  // Error state: the error text, the icon and the thick field border.
  ...pairs(["danger"], [...pageSurfaces, "dangerSurface"], "text", "error"),
  ...pairs(["danger"], pageSurfaces, "ui", "error"),
  // Disabled state: readable text and a visible border.
  ...pairs(["disabledForeground"], ["disabledSurface", ...pageSurfaces], "text", "disabled"),
  ...pairs(["disabledBorder"], pageSurfaces, "ui", "disabled"),
];
