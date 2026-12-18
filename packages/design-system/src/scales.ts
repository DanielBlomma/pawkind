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
