import { useLocale } from "next-intl";
import { useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import { createDraft, isSure, type CreateError } from "../../lib/createDraft";
import { keepPending, type NewDraft, type PendingDraft } from "../../lib/pendingDraft";
import { useDashboard } from "../DashboardContext";
import { useOnce } from "../draftEditor/useOnce";

/**
 * Continue of step 2 for an approved own shelter (B-180): the API makes the draft, and its page opens. Until the API gives
 * a sure answer, the facts are locked and Continue tries again.
 */
export function useCreateDraft(found: PendingDraft | null) {
  const router = useRouter();
  const page = useLocale() as Locale;
  const { api, shelterId, query } = useDashboard();
  const { busy, once } = useOnce();
  const [pending, setPending] = useState(found);
  const [error, setError] = useState<CreateError | null>(found && "unavailable");
  const keep = (next: PendingDraft | null) => (setPending(next), keepPending(shelterId, next));

  /** The photo can still change in step 1. */
  async function create({ photo, photoSha256, ...facts }: NewDraft) {
    const { key = crypto.randomUUID(), draft = { ...facts, locale: page } } = pending ?? {};
    const request = { key, draft: { ...draft, photo, photoSha256 } };
    keep(request);
    setError(null);
    const made = await createDraft(shelterId, page, request);
    if ("id" in made) {
      keepPending(shelterId, null);
      router.replace(`/shelters/drafts/${made.id}${query}`);
      return true;
    }
    setError(made.error);
    if (isSure(made.error, !pending)) keep(null);
    return false;
  }

  /** create undefined: the browser keeps the draft. */
  const send = (draft: NewDraft) => void once(() => create(draft));
  return { busy, locked: busy || pending !== null, error, create: api ? send : undefined };
}

export type CreateDraft = ReturnType<typeof useCreateDraft>;
