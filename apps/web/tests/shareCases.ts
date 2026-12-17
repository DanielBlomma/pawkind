import { expect } from "vitest";

/** No amount and no receipt reference. */
export const expectNoPrivateData = (value: string) => expect(value).not.toMatch(/SIM-|RM|\b20\b/);

export const cases = [
  { locale: "en", share: "Share", copy: "Copy link", text: "Please support Vaccines for Milo on PawKind." },
  { locale: "ms", share: "Kongsi", copy: "Salin pautan", text: "Sila sokong Vaksin untuk Milo di PawKind." },
] as const;
