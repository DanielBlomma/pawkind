import { useLocale } from "next-intl";
import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import { createDraft, type CreateError } from "../../lib/createDraft";
import type { FactsInput } from "../../lib/newCampaign";
import { evidenceOnItsWay } from "../../lib/ownEvidence";
import { readPending, type NewDraft, type PendingDraft } from "../../lib/pendingRecord";
import { useDashboard } from "../DashboardContext";
import { useOnce } from "../draftEditor/useOnce";

/**
 * Continue of step 2 for an approved shelter (B-180): the API makes the draft, and its page opens. While the API can have
 * a draft with these facts, they are locked. found: the request before a reload.
 */
export function useCreateDraft(found?: PendingDraft) {
  const router = useRouter();
  const page = useLocale() as Locale;
  const { api, shelterId, query } = useDashboard();
  const { busy, once } = useOnce();
  const request = useRef(found);
  const [locked, setLocked] = useState(Boolean(found));
  const [error, setError] = useState<CreateError | null>(found ? "unavailable" : null);

  /** The photo can still change in step 1. The draft page sends the evidence (useOwnEvidence), when the form has its file. */
  async function create({ photo, photoSha256, ...facts }: NewDraft, evidence: FactsInput["evidence"]) {
    const { key, draft } = request.current ?? { key: crypto.randomUUID(), draft: { ...facts, locale: page } };
    const next = { key, draft: { ...draft, photo, photoSha256 } };
    setError(null);
    const made = await createDraft(shelterId, page, next);
    if ("id" in made) {
      if (evidence instanceof File) evidenceOnItsWay.set(made.id, evidence);
      return router.replace(`/shelters/drafts/${made.id}${query}`), true;
    }
    request.current = readPending(shelterId).request;
    setLocked(Boolean(request.current));
    setError(made.error);
    return false;
  }

  /** create undefined: the browser keeps the draft. */
  const send = api ? (draft: NewDraft, evidence: FactsInput["evidence"]) => void once(() => create(draft, evidence)) : undefined;
  return { busy, locked: busy || locked, error, create: send };
}

export type CreateDraft = ReturnType<typeof useCreateDraft>;
