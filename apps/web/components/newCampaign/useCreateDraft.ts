import { useLocale } from "next-intl";
import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import { createDraft, type NewDraft } from "../../lib/createDraft";
import type { OwnError } from "../../lib/ownCampaign";
import { useDashboard } from "../DashboardContext";
import { useOnce } from "../draftEditor/useOnce";

/**
 * Continue of step 2 for an approved own shelter (B-180): the API makes the draft, and the draft page opens in place of the
 * form, where the AI draft starts (B-28). Its facts never change after that (B-83), so no way leads back to the form. The
 * same facts always have the same key: a second push after a lost answer gives the same draft.
 */
export function useCreateDraft(draft: NewDraft | null) {
  const router = useRouter();
  const locale = useLocale() as Locale;
  const { api, shelterId, query } = useDashboard();
  const keys = useRef<Record<string, string>>({});
  const { busy, once } = useOnce();
  const [error, setError] = useState<OwnError | null>(null);

  async function create() {
    if (!draft) return false;
    setError(null);
    const key = (keys.current[JSON.stringify(draft)] ??= crypto.randomUUID());
    const made = await createDraft(shelterId, key, locale, draft);
    if (!("error" in made)) return router.replace(`/shelters/drafts/${made.campaign.id}${query}`), true;
    setError(made.error);
    return false;
  }

  /** create undefined: the browser keeps the draft, and step 3 is in the form. */
  return { busy, error, create: api ? () => void once(create) : undefined };
}

export type CreateDraft = ReturnType<typeof useCreateDraft>;
