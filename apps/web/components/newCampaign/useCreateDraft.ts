import { useLocale } from "next-intl";
import { useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import { createDraft, isRefusal, type CreateError } from "../../lib/createDraft";
import type { NewDraft, PendingDraft } from "../../lib/pendingDraft";
import { useDashboard } from "../DashboardContext";
import { useOnce } from "../draftEditor/useOnce";
import { usePending } from "./usePending";

/**
 * Continue of step 2 for an approved own shelter (B-180): the API makes the draft, and its page opens. Until the API gives
 * a sure answer, the facts are locked. found: the request before a reload.
 */
export function useCreateDraft(found: PendingDraft | null) {
  const router = useRouter();
  const page = useLocale() as Locale;
  const { api, shelterId, query } = useDashboard();
  const { busy, once } = useOnce();
  const { pending, keep } = usePending(shelterId, found);
  const [locked, setLocked] = useState(found !== null);
  const [error, setError] = useState<CreateError | null>(found && (found.id ? "photo" : "unavailable"));

  async function create({ photo, photoSha256, ...facts }: NewDraft) {
    const first = pending.current === null;
    const { draft = { ...facts, locale: page }, ...known } = pending.current ?? { key: crypto.randomUUID() };
    setError(null);
    const failed = await createDraft(shelterId, page, { ...known, draft: { ...draft, photo, photoSha256 } }, keep);
    if (!failed) {
      router.replace(`/shelters/drafts/${pending.current?.id}${query}`);
      return true;
    }
    if (first && isRefusal(failed)) keep(null);
    setLocked(pending.current !== null);
    setError(failed);
    return false;
  }

  /** create undefined: the browser keeps the draft. */
  return { busy, locked: busy || locked, error, create: api ? (draft: NewDraft) => void once(() => create(draft)) : undefined };
}

export type CreateDraft = ReturnType<typeof useCreateDraft>;
