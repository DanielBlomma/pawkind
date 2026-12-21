export const keys = ["pawkind-theme", "pawkind-text-size", "pawkind-view", "pawkind-motion"];
export const allOn = {
  "pawkind-theme": "high-contrast",
  "pawkind-text-size": "large",
  "pawkind-view": "simple",
  "pawkind-motion": "reduce",
};
export const allOnAttributes = { theme: "high-contrast", textSize: "large", view: "simple", motion: "reduce" };
export const pages = ["", "/shelters", "/sponsors", "/settings", "/help"];
export const labels = {
  en: ["High contrast", "Larger text", "Simplified view", "Reduced motion"],
  ms: ["Kontras tinggi", "Teks lebih besar", "Paparan ringkas", "Kurangkan gerakan"],
};
/** The label of the Theme select of the settings page. It is before the checkboxes in the Tab order. */
export const theme = { en: "Theme", ms: "Tema" };
export const widths = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

export const standardLook = { background: "rgb(247, 241, 227)", fontSize: "16px", menu: "row", motion: null };
export const allOnLook = { background: "rgb(255, 255, 255)", fontSize: "20px", menu: "column", motion: "reduce" };

/** The controls of the header, in the order of the Tab key. */
export const shellOrder = {
  en: ["Skip to main content", "PawKind", "Discover", "For shelters", "For sponsors", "How it works", "EN English", "BM Bahasa Melayu", "Donate"],
  ms: ["Langkau ke kandungan utama", "PawKind", "Teroka", "Untuk pusat perlindungan", "Untuk penaja", "Cara ia berfungsi", "EN English", "BM Bahasa Melayu", "Derma"],
};

export const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The K1 steps: each label, the change of the look and the name of the screenshot. */
export const changes = [
  ["High contrast", { background: "rgb(255, 255, 255)" }, "contrast"],
  ["Larger text", { fontSize: "20px" }, "larger-text"],
  ["Simplified view", { menu: "column" }, "simplified"],
  ["Reduced motion", { motion: "reduce" }, "reduced-motion"],
] as const;
