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
export const widths = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

export const standardLook = { background: "rgb(247, 241, 227)", fontSize: "16px", menu: "row", motion: null };
export const allOnLook = { background: "rgb(255, 255, 255)", fontSize: "20px", menu: "column", motion: "reduce" };

export const shellOrder = {
  en: ["Skip to main content", "PawKind", "English", "Bahasa Melayu", "Theme", "Discover", "For shelters", "For sponsors", "Settings", "Help", "Donate"],
  ms: ["Langkau ke kandungan utama", "PawKind", "English", "Bahasa Melayu", "Tema", "Teroka", "Untuk pusat perlindungan", "Untuk penaja", "Tetapan", "Bantuan", "Derma"],
};

export const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The K1 steps: each label, the change of the look and the name of the screenshot. */
export const changes = [
  ["High contrast", { background: "rgb(255, 255, 255)" }, "contrast"],
  ["Larger text", { fontSize: "20px" }, "larger-text"],
  ["Simplified view", { menu: "column" }, "simplified"],
  ["Reduced motion", { motion: "reduce" }, "reduced-motion"],
] as const;
