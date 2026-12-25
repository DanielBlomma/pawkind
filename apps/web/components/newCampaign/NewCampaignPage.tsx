"use client";

import { useEffect, useState } from "react";

import { usePathname, useRouter } from "../../i18n/navigation";
import { readPending, type PendingDraft } from "../../lib/pendingDraft";
import { useDashboard } from "../DashboardContext";
import { DraftEditorPage } from "../draftEditor/DraftEditorPage";
import { NewCampaignForm } from "./NewCampaignForm";

const draftAddress = /^\/shelters\/drafts\/([^/]+)$/;

/**
 * The form of a new campaign. Step 3 gives this page the address of its draft (showDraftAddress). When Back of the browser
 * opens the page again with that address, it shows the draft and not an empty form. A create request that got no sure
 * answer opens step 2 again (useCreateDraft). When it was done, its draft opens.
 */
export function NewCampaignPage() {
  const { api, shelterId, query } = useDashboard();
  const router = useRouter();
  const id = draftAddress.exec(usePathname())?.[1];
  const [opened] = useState(id);
  const [found, setFound] = useState<PendingDraft | null>(null);
  // After the hydration, because the server has no sessionStorage.
  useEffect(() => {
    const pending = api ? readPending(shelterId) : null;
    if (pending && "done" in pending) router.replace(`/shelters/drafts/${pending.done}${query}`);
    else void Promise.resolve(pending).then(setFound);
  }, [api, shelterId, query, router]);
  if (opened) return <DraftEditorPage id={decodeURIComponent(opened)} />;
  return <NewCampaignForm key={found?.key} found={found} />;
}
