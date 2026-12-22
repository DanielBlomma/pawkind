/** A possible duplicate in the review queue (B-33): the same story or the same photo hash as the other campaign. Only a mark for the moderator. */
export type Duplicate = {
  reason: "story" | "photo";
  campaign: { id: string; name: Record<string, string>; status: string; shelter: { id: string; name: string } };
};
