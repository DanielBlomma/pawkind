import { DemoRejected } from "../demo/DemoRejected";
import { DraftSourceLabel } from "./DraftSourceLabel";
import type { DraftSource } from "./useAiDraft";

/** The notes above the edit fields: why the demo moderator rejected the campaign, and the source of the draft text. */
export function EditNotes({ source, reason }: { source: DraftSource; reason?: string }) {
  return (
    <>
      {reason && <DemoRejected reason={reason} />}
      <DraftSourceLabel source={source} />
    </>
  );
}
