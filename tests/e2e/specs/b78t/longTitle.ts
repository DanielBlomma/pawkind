// A Malay title of 1,000 characters (the longest text of the campaign editor, #2366).
export const title = "Pembedahan mata yang sangat penting untuk Luna, kucing jalanan dari Kuala Lumpur. ".repeat(13).slice(0, 999) + ".";

const photo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const parts = { title, story: "Luna tidur di bawah matahari.", need: "Bil pembedahan mata." };
const facts = { animalName: "Luna", species: "cat", age: "3", careNeed: "Mata", target: 1500, evidenceName: "vet.pdf", photo, createdAt: "2026-12-17T08:00:00.000Z" };

/** A published new campaign of the demo shelter in the tab, with the long title. */
export const longTitleCampaign = { id: "long-title", ...facts, parts, status: "published" };

/** In the browser: the overflow of the element with exactly this text (side, down) and the page side scroll. */
export function overflow(text: string) {
  const found = [...document.querySelectorAll("main *")].find((node) => node.textContent === text);
  const page = document.documentElement;
  if (!found) return [-1, -1, -1];
  return [found.scrollWidth - found.clientWidth, found.scrollHeight - found.clientHeight, page.scrollWidth - page.clientWidth];
}
