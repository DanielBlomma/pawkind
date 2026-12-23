import type { CareNeed, SharePost } from "./shareKit";

/** A part of a post: text in the post language, the care need in the shelter language, or the campaign link. */
export type PostPart = { kind: "text" | "care" | "link"; text: string };

/**
 * The parts of a post, in sequence: together they are the full text. The link is the last one in the text, and the
 * care need is the last one before the link, as in each template. A part that the text does not have is plain text.
 */
export function postParts({ text, link }: SharePost, care: CareNeed): PostPart[] {
  const linkAt = text.lastIndexOf(link);
  const head = linkAt < 0 ? text : text.slice(0, linkAt);
  const careAt = care.text ? head.lastIndexOf(care.text) : -1;
  const parts: PostPart[] =
    careAt < 0
      ? [{ kind: "text", text: head }]
      : [
          { kind: "text", text: head.slice(0, careAt) },
          { kind: "care", text: care.text },
          { kind: "text", text: head.slice(careAt + care.text.length) },
        ];
  if (linkAt >= 0) parts.push({ kind: "link", text: link }, { kind: "text", text: text.slice(linkAt + link.length) });
  return parts.filter((part) => part.text);
}
