"use client";

import { useLocale } from "next-intl";
import { useState } from "react";

import type { Locale } from "../../i18n/routing";
import { hintOf, type DemoCampaign } from "../../lib/demo/demoTypes";
import { openUnsaved } from "../../lib/demo/openUnsaved";
import { useDemoStore } from "../../lib/demo/useDemoStore";
import { DraftEditor } from "../draftEditor/DraftEditor";
import { DraftNotFound } from "../draftEditor/DraftNotFound";
import { PublishedView } from "../draftEditor/PublishedView";
import { NewCampaignForm } from "../newCampaign/NewCampaignForm";

/**
 * campaign: of the demo store. Without it, the unsaved campaign of the tab opens step 3 again (B-196). The form then stays
 * open after its save, so the shelter can continue to type.
 */
function DemoDraft({ id, campaign }: { id: string; campaign?: DemoCampaign }) {
  const page = useLocale() as Locale;
  const [unsaved] = useState(() => (campaign ? null : openUnsaved(id, page)));
  if (unsaved) return <NewCampaignForm unsaved={unsaved} />;
  if (!campaign) return <DraftNotFound />;
  const { status, parts } = campaign;
  if ((status === "waiting" || status === "published") && parts) {
    return <PublishedView campaign={campaign} parts={parts} status={status} hint={hintOf(status)} />;
  }
  return <DraftEditor campaign={campaign} />;
}

/** A campaign of the demo store. A sent one shows its preview with the status; a Draft or a Rejected one the editor. */
export function DemoDraftPage({ id }: { id: string }) {
  const demo = useDemoStore();
  return demo && <DemoDraft id={id} campaign={demo.campaigns.find((item) => item.id === id)} />;
}
