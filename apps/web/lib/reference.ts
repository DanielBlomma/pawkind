/** The short references of the simulated sponsorships, and the local date of a moment. */

/** Letters and digits without 0, O, 1 and I, so that a person can read the reference without errors. */
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** For example "SIM-7KQ4-M2XD". The prefix SIM shows that the sponsorship is simulated. */
export function newReference(): string {
  const values = crypto.getRandomValues(new Uint8Array(8));
  const chars = Array.from(values, (value) => alphabet[value % alphabet.length]).join("");
  return `SIM-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

export const referencePattern = /^SIM-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/;

/** The local date of a moment as YYYY-MM-DD. */
export function localDate(moment: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`;
}
