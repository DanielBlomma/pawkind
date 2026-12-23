/**
 * The fonts of Daniel's artifact (SIL OFL, self-hosted by the app): Inter for the text, Outfit for the headings and
 * JetBrains Mono for small labels. The system fonts after them cover English and Bahasa Melayu.
 */
export const fontFamily =
  'Inter, system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif';
export const fontDisplay = "Outfit, sans-serif";
export const fontMono = '"JetBrains Mono", monospace';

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
  space5: "2rem",
  space6: "3rem",
  // The type scale. Each candidate look picks its heading sizes from it.
  fontSizeSmall: "0.875rem",
  fontSizeBase: "1rem",
  fontSizeLarge: "1.25rem",
  fontSizeXl: "1.5rem",
  fontSize2xl: "1.75rem",
  fontSize3xl: "2rem",
  fontSize4xl: "2.25rem",
  lineHeightBody: "1.5",
  lineHeightHeading: "1.25",
  // Softer corners and shadows. The shadows are neutral, so they suit each colour theme.
  radiusMedium: "0.75rem",
  radiusLarge: "1rem",
  radiusXl: "1.25rem",
  radiusPill: "999px",
  shadowSmall: "0 1px 3px rgb(0 0 0 / 0.1)",
  shadowMedium: "0 4px 14px rgb(0 0 0 / 0.1)",
  // The shadow of a campaign card in the Discover cream section (B-96), a dark green shade of the foreground.
  shadowCard: "rgba(16, 36, 27, 0.06) 0 1px 2px, rgba(16, 36, 27, 0.35) 0 18px 40px -24px",
} as const;

export type SizeToken = keyof typeof sizes;
