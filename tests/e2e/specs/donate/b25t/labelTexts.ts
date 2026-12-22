import type { Page } from "@playwright/test";

/** The texts and the proof pictures of the B-25 K3 test. */
export const text = {
  en: { notice: "All payments are simulated.", confirm: "I have paid (simulated)", sim: "Simulated", pay: "Payment" },
  ms: { notice: "Semua bayaran ialah simulasi.", confirm: "Saya sudah bayar (simulasi)", sim: "Simulasi", pay: "Pembayaran" },
};
export const shot = (page: Page, name: string) => page.screenshot({ path: `../../.orkestern/bevis/${name}.png`, fullPage: true });
