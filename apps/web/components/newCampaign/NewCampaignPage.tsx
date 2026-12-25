"use client";

import { useEffect, useState } from "react";

import { usePathname, useRouter } from "../../i18n/navigation";
import { readPending, type PendingDraft } from "../../lib/pendingRecord";
import { useDashboard } from "../DashboardContext";
import { DraftEditorPage } from "../draftEditor/DraftEditorPage";
import { NewCampaignForm } from "./NewCampaignForm";

const draftAddress = /^\/shelters\/drafts\/([^/]+)$/;

/**
 * The form of a new campaign. Step 3 gives this page the address of its draft (showDraftAddress). When Back of the browser
 * opens the page again with that address, it shows the draft and not an empty form. A create request that got no sure
 * answer opens step 2 again (useCreateDraft). When the API made the draft, its page opens.
 */
export function NewCampaignPage() {
  const { api, shelterId, query } = useDashboard();
  const router = useRouter();
  const id = draftAddress.exec(usePathname())?.[1];
  const [opened] = useState(id);
  const [found, setFound] = useState<PendingDraft>();
  // After the hydration, because the server has no sessionStorage.
  useEffect(() => {
    if (!api) return;
    const { made, request } = readPending(shelterId);
    if (made) router.replace(`/shelters/drafts/${made}${query}`);
    else void Promise.resolve(request).then(setFound);
  }, [api, shelterId, query, router]);
  if (opened) return <DraftEditorPage id={decodeURIComponent(opened)} />;
  return <NewCampaignForm key={found?.key} found={found} />;
}
