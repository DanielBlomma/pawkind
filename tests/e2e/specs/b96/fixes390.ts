import type { Page } from "@playwright/test";

const photo = "#story > div > div:nth-child(2) > div:first-child";
const veil = (shade: string) => `{ content: ""; position: absolute; inset: 0; background: rgba(${shade}, 0.7); }`;

/** The #2808 corrections of the artifact at 390 CSS px (orchestrator, plan-b96 T1). Each rule has its reason. */
const css = `
/* #2808 4.5:1 contrast: the hero text is on the photo, so a 70 % veil darkens it. */
section:first-of-type > div[aria-hidden] > div::after ${veil("7, 23, 15")}
/* #2808 4.5:1 contrast: the same veil on the Chapter 01 photo. */
${photo} > div:nth-child(2)::after ${veil("0, 0, 0")}
/* #2808 no overlap: the panel texts are in the flow, so the photo box grows. */
${photo} {
  display: flex; flex-direction: column; justify-content: space-between; gap: 16px; padding: 24px 28px 26px;
  overflow: visible !important;
}
${photo} > img { position: absolute; inset: 0; }
${photo} > div:nth-child(n + 3) { position: relative !important; inset: auto !important; }
/* #2808 4.5:1 contrast: the Demo tag on the bright photo has a black background. */
${photo} > div:nth-child(3) > span:last-child { flex: none; background: #000; }
/* #2808 no cut text: the scenes are one column. */
#story ol { grid-template-columns: 1fr !important; gap: 20px !important; }
#story ol > li { padding: 0 !important; }
#story ol > li:nth-child(2) { padding: 14px 18px 16px !important; margin-top: 0 !important; }
`;

/** Adds the corrections at 390 CSS px. 1280 stays the pure artifact. */
export async function fixArtifact(page: Page, width: number) {
  if (width === 390) await page.addStyleTag({ content: css });
}
