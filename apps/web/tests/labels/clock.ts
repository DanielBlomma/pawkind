import { campaignLabels, type LabelData } from "../../lib/campaignLabels";

/** A fixed clock and a campaign with no true rule, for the tests of the label rules (B-73). */
export const now = Date.parse("2026-12-21T12:00:00Z");
export const day = 24 * 60 * 60 * 1000;
export const iso = (time: number) => new Date(time).toISOString();
const none: LabelData = { verified: false, raised: 0, target: 1000 };
export const labels = (data: Partial<LabelData>) => campaignLabels({ ...none, ...data }, now);
