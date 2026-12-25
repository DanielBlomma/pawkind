"use client";

import { useState } from "react";

import { usePathname } from "../../i18n/navigation";
import { DraftEditorPage } from "../draftEditor/DraftEditorPage";
import { NewCampaignForm } from "./NewCampaignForm";

const draftAddress = /^\/shelters\/drafts\/([^/]+)$/;

/**
 * The form of a new campaign. Step 3 gives this page the address of its draft (showDraftAddress). When Back of the browser
 * opens the page again with that address, it shows the draft and not an empty form.
 */
export function NewCampaignPage() {
  const id = draftAddress.exec(usePathname())?.[1];
  const [opened] = useState(id);
  return opened ? <DraftEditorPage id={decodeURIComponent(opened)} /> : <NewCampaignForm />;
}
