import { texts, type Loc } from "../b19/login";

/** The lines of the history page of a new campaign: AI draft, approval of the text, then the moderator decision. */
export function history(locale: Loc, model: string | null) {
  const p = texts[locale].Provenance;
  return [
    [p.what.ai_draft, p.statuses.succeeded, model ?? p.noModel],
    [p.what.revision_approval, p.statuses.approved, p.roles.member],
    [p.what.moderator_decision, p.statuses.rejected, p.roles.moderator],
  ];
}
