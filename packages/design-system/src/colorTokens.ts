/**
 * Semantic colour tokens for PawKind. The colours are exploratory tokens, not universal meanings (plan section 3).
 */
export type ColorToken =
  | "surface"
  | "surfaceRaised"
  | "foreground"
  | "foregroundMuted"
  | "primaryAction"
  | "onPrimaryAction"
  | "link"
  | "accent"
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
