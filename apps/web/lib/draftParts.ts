/** The parts of a campaign draft, in the sequence of the editor and the preview. */
export const draftPartNames = ["title", "story", "need"] as const;
export type DraftPartName = (typeof draftPartNames)[number];
export type DraftParts = Record<DraftPartName, string>;
/** The parts that the shelter changed, and the number of its changes: a higher count is a later text. */
export type DraftEdits = Partial<DraftParts> & { count?: number };

/** The maximum length of each part. Decision #2366 gives 1,000 characters for the story. */
export const draftTextMax = 1000;

export type DraftPartError = "required" | "tooLong";
export type DraftPartErrors = Partial<Record<DraftPartName, DraftPartError>>;

/** The errors of the parts, in the sequence of the parts. No key means no error. */
export function checkParts(parts: DraftParts): DraftPartErrors {
  const errors: DraftPartErrors = {};
  for (const name of draftPartNames) {
    const text = parts[name].trim();
    if (text === "") errors[name] = "required";
    else if (text.length > draftTextMax) errors[name] = "tooLong";
  }
  return errors;
}

/** True for the parts of a stored campaign: all three texts, or none. */
export function isSavedParts(value: unknown): value is DraftParts | undefined {
  const parts = value as Record<string, unknown> | null | undefined;
  if (parts === undefined) return true;
  return typeof parts === "object" && parts !== null && draftPartNames.every((name) => typeof parts[name] === "string");
}

export const sameParts = (a: DraftParts, b: DraftParts) => draftPartNames.every((name) => a[name] === b[name]);

/** The parts with the spaces at the start and the end removed, as Save and Send keep them. */
export const trimParts = (parts: DraftParts): DraftParts => ({
  title: parts.title.trim(),
  story: parts.story.trim(),
  need: parts.need.trim(),
});
