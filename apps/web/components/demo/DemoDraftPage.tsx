"use client";

import { hintOf } from "../../lib/demo/demoTypes";
import { useDemoStore } from "../../lib/demo/useDemoStore";
import { DraftEditor } from "../draftEditor/DraftEditor";
import { DraftNotFound } from "../draftEditor/DraftNotFound";
import { PublishedView } from "../draftEditor/PublishedView";

/** A campaign of the demo store. A sent one shows its preview with the status; a Draft or a Rejected one the editor. */
export function DemoDraftPage({ id }: { id: string }) {
  const demo = useDemoStore();
  if (!demo) return null;
  const campaign = demo.campaigns.find((item) => item.id === id);
  if (!campaign) return <DraftNotFound />;
  const { status, parts } = campaign;
  if ((status === "waiting" || status === "published") && parts) {
    return <PublishedView campaign={campaign} parts={parts} status={status} hint={hintOf(status)} />;
  }
  return <DraftEditor campaign={campaign} />;
}
