import type { LabelKey } from "../lib/campaignLabels";

/** The path of the icon of each label (B-73), in a 24 × 24 box. */
const paths: Record<LabelKey, string> = {
  // A heart.
  needsExtraHelp: "M12 20 C5 15 3 11 5 8 C7 5 10 6 12 9 C14 6 17 5 19 8 C21 11 19 15 12 20 Z",
  // A flag on a pole.
  almostThere: "M6 21 V4 M6 4 H17 L14 8 L17 12 H6",
  // A shield with a tick.
  verifiedNeed: "M12 3 L19 6 V11 C19 15.5 16 19 12 21 C8 19 5 15.5 5 11 V6 Z M9 12 L11 14 L15 10",
  // A star with four points.
  new: "M12 3 L14 10 L21 12 L14 14 L12 21 L10 14 L3 12 L10 10 Z",
};

/** The icon of a label. It is decoration: the text of the label gives the meaning, so screen readers skip it. */
export function LabelIcon({ label }: { label: LabelKey }) {
  return (
    <svg className="label-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <path d={paths[label]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
