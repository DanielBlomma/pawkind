import type { ColorToken } from "./colorTokens";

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
