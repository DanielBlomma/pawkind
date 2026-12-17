/** The parts of a campaign draft, in the sequence of the editor and the preview. */
export const draftPartNames = ["title", "story", "need"] as const;
export type DraftPartName = (typeof draftPartNames)[number];
export type DraftParts = Record<DraftPartName, string>;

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

/** The parts with the spaces at the start and the end removed, as the preview shows and Publish keeps them. */
export const trimParts = (parts: DraftParts): DraftParts => ({
  title: parts.title.trim(),
  story: parts.story.trim(),
  need: parts.need.trim(),
});
