/**
 * Semantic design tokens for PawKind. This file is the one source of the colour values.
 * The colours are exploratory tokens, not universal meanings (plan section 3).
 */

export type ColorToken =
  | "surface"
  | "surfaceRaised"
  | "foreground"
  | "foregroundMuted"
  | "primaryAction"
  | "onPrimaryAction"
  | "link"
  | "border"
  | "focus"
  | "danger"
  | "dangerSurface"
  | "warning"
  | "warningSurface"
  | "success"
  | "successSurface"
  | "info"
  | "infoSurface"
  | "disabledSurface"
  | "disabledForeground"
  | "disabledBorder";

export type Theme = Record<ColorToken, string>;

export const themeNames = ["default", "high-contrast"] as const;
export type ThemeName = (typeof themeNames)[number];

export const themes: Record<ThemeName, Theme> = {
  // Deep teal, warm neutrals, restrained amber and high-contrast ink.
  default: {
    surface: "#FBF8F3",
    surfaceRaised: "#FFFFFF",
    foreground: "#1C2321",
    foregroundMuted: "#4D5552",
    primaryAction: "#0F5C55",
    onPrimaryAction: "#FFFFFF",
    link: "#0F5C55",
    border: "#6E7672",
    focus: "#A34A00",
    danger: "#B3261E",
    dangerSurface: "#FCEDEB",
    warning: "#7A4A00",
    warningSurface: "#FFF3D6",
    success: "#1E6B3A",
    successSurface: "#E8F4EA",
    info: "#0F5C55",
    infoSurface: "#E6F2F0",
    disabledSurface: "#ECE8E1",
    disabledForeground: "#555B58",
    disabledBorder: "#8A8F8C",
  },
  // A light theme with black ink and borders, for users who select more contrast.
  "high-contrast": {
    surface: "#FFFFFF",
    surfaceRaised: "#FFFFFF",
    foreground: "#000000",
    foregroundMuted: "#1A1A1A",
    primaryAction: "#00332F",
    onPrimaryAction: "#FFFFFF",
    link: "#00332F",
    border: "#000000",
    focus: "#7A3300",
    danger: "#8B0000",
    dangerSurface: "#FFFFFF",
    warning: "#4D2E00",
    warningSurface: "#FFFFFF",
    success: "#0A3F1E",
    successSurface: "#FFFFFF",
    info: "#00332F",
    infoSurface: "#FFFFFF",
    disabledSurface: "#E0E0E0",
    disabledForeground: "#262626",
    disabledBorder: "#4D4D4D",
  },
};

/** System fonts first, with fallbacks that cover Latin script for English and Bahasa Melayu. */
export const fontFamily =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif';

/** Sizes that do not change with the theme. */
export const sizes = {
  minTarget: "max(44px, 2.75rem)", // 44 CSS px or more, also when the user sets a small default font size
  focusWidth: "3px",
  focusOffset: "2px",
  borderWidth: "2px",
  errorBorderWidth: "3px",
  radius: "0.375rem",
  space1: "0.25rem",
  space2: "0.5rem",
  space3: "1rem",
  space4: "1.5rem",
} as const;

/**
 * kind "text": normal text, 4.5:1. kind "large-text": 24px, or 18.66px bold, and larger, 3:1.
 * kind "ui": borders, icons and focus indicators, 3:1.
 */
export type ContrastKind = "text" | "large-text" | "ui";
export type ContrastState = "default" | "focus" | "error" | "disabled";

export interface ContrastPair {
  foreground: ColorToken;
  background: ColorToken;
  kind: ContrastKind;
  state: ContrastState;
}

export const minimumRatio: Record<ContrastKind, number> = {
  text: 4.5,
  "large-text": 3,
  ui: 3,
};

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

/** Each foreground and background pair that the components use. The same list applies to each theme. */
export const contrastPairs: ContrastPair[] = [
  // Default state: text, links and control borders on the page and on cards and fields.
  ...pairs(["foreground", "foregroundMuted", "link"], [...pageSurfaces, ...statusSurfaces], "text", "default"),
  ...pairs(["onPrimaryAction"], ["primaryAction"], "text", "default"),
  ...pairs(["primaryAction"], ["surfaceRaised"], "text", "default"), // secondary button
  ...pairs(["border", "primaryAction"], pageSurfaces, "ui", "default"),
  // Status messages: the tone colour is the title text, the icon and the border.
  ...statusTones.flatMap((tone) =>
    pairs([tone], [`${tone}Surface` as ColorToken, ...pageSurfaces], "text", "default"),
  ),
  // Focus state: the focus outline sits on each surface that can hold a control.
  ...pairs(["focus"], [...pageSurfaces, ...statusSurfaces], "ui", "focus"),
  // Error state: the error text, the icon and the thicker field border.
  ...pairs(["danger"], [...pageSurfaces, "dangerSurface"], "text", "error"),
  ...pairs(["danger"], pageSurfaces, "ui", "error"),
  // Disabled state: the text stays readable, and the border stays visible.
  ...pairs(["disabledForeground"], ["disabledSurface", ...pageSurfaces], "text", "disabled"),
  ...pairs(["disabledBorder"], pageSurfaces, "ui", "disabled"),
];

const cssName = (token: string) => `--pk-color-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
const sizeName = (token: string) => `--pk-${token.replace(/[A-Z0-9]/g, (c) => `-${c.toLowerCase()}`)}`;

const declarations = (values: Record<string, string>, name: (token: string) => string) =>
  Object.entries(values)
    .map(([token, value]) => `${name(token)}:${value};`)
    .join("");

/** The CSS custom properties for each theme. The default theme is on :root. */
export function themeCss(): string {
  const root = `:root{${declarations(themes.default, cssName)}${declarations(sizes, sizeName)}--pk-font-family:${fontFamily};}`;
  const highContrast = `[data-theme="high-contrast"]{${declarations(themes["high-contrast"], cssName)}}`;
  return root + highContrast;
}
