import { useLocale } from "next-intl";
import { useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import { createDraft, type CreateError } from "../../lib/createDraft";
import type { NewDraft, PendingDraft } from "../../lib/pendingDraft";
import { useDashboard } from "../DashboardContext";
import { useOnce } from "../draftEditor/useOnce";
import { usePending } from "./usePending";

/**
 * Continue of step 2 for an approved shelter (B-180): the API makes the draft, and its page opens. Until the API gives
 * a sure answer, the facts are locked.
 */
export function useCreateDraft(found: PendingDraft | null) {
  const router = useRouter();
  const page = useLocale() as Locale;
  const { api, shelterId, query } = useDashboard();
  const { busy, once } = useOnce();
  const { pending, keep, locked } = usePending(shelterId, found);
  const [error, setError] = useState<CreateError | null>(found && (found.id ? "photo" : "unavailable"));

  async function create({ photo, photoSha256, ...facts }: NewDraft) {
    const first = pending.current === null;
    const { draft = { ...facts, locale: page }, ...known } = pending.current ?? { key: crypto.randomUUID() };
    setError(null);
    const made = await createDraft(shelterId, page, { ...known, draft: { ...draft, photo, photoSha256 } }, keep);
    if ("id" in made) return router.replace(`/shelters/drafts/${made.id}${query}`), true;
    // A refusal: the API has no draft.
    if (first && made.error !== "unavailable" && !pending.current?.id) keep(null);
    setError(made.error);
    return false;
  }

  /** photoLocked: the API can have the photo. create undefined: the browser keeps the draft. */
  const send = api ? (draft: NewDraft) => void once(() => create(draft)) : undefined;
  return { busy, error, locked: busy || locked, photoLocked: busy || error === "photo", create: send };
}

export type CreateDraft = ReturnType<typeof useCreateDraft>;
