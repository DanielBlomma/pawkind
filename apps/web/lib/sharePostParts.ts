/**
 * A part of a post, in sequence (services/workflows/workflows/share_kit/templates.py): text in the post language, the
 * care need as the shelter wrote it (in the language of the facts), or the campaign link.
 */
export type PostPart = { kind: "text" | "care_need" | "link"; text: string };

const kinds: readonly unknown[] = ["text", "care_need", "link"];

/** True only for parts that together are the full text of the post. */
export function isPostParts(value: unknown, text: string): value is PostPart[] {
  if (!Array.isArray(value)) return false;
  const known = value.every((part: Partial<PostPart> | null) => kinds.includes(part?.kind) && typeof part?.text === "string");
  return known && value.map((part: PostPart) => part.text).join("") === text;
}
