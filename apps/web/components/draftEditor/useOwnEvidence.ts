import { useEffect, useEffectEvent, useState } from "react";

import { evidenceFileError, type EvidenceFileError } from "../../lib/evidenceFile";
import { evidenceOnItsWay, evidenceSaved, uploadEvidence, type EvidenceResult } from "../../lib/ownEvidence";
import { useDashboard } from "../DashboardContext";
import { useOnce } from "./useOnce";

/** missing: the API has no file. unclear: the API did not tell if it has the file. */
export type EvidenceState = "checking" | "missing" | "unclear" | "saving" | EvidenceResult | EvidenceFileError;

/**
 * The evidence file of a campaign of the API (B-156). When the editor opens, the file of the form goes to the API, or the
 * page asks if the API has a file. opened: the campaign, or none for a draft of the tab. campaignId then makes the
 * campaign before the upload.
 */
export function useOwnEvidence(opened: string | undefined, campaignId: () => Promise<string | undefined>) {
  const { shelterId } = useDashboard();
  const [state, setState] = useState<EvidenceState>(opened ? "checking" : "missing");
  const [waiting, setWaiting] = useState<File>();
  const { once } = useOnce();

  async function send(file: File) {
    setWaiting(file);
    setState("saving");
    const id = await campaignId();
    setState(id ? await uploadEvidence(shelterId, id, file) : "unknown");
    return false;
  }

  async function check(id: string) {
    setState("checking");
    const saved = await evidenceSaved(shelterId, id);
    setState(saved === null ? "unclear" : saved ? "saved" : "missing");
    return false;
  }

  /** A file of the field. */
  function select(file: File) {
    const error = evidenceFileError(file);
    if (error) setState(error);
    else void once(() => send(file));
  }

  const retry = () => void once(async () => (waiting ? send(waiting) : opened ? check(opened) : false));

  const open = useEffectEvent((id: string) => {
    const file = evidenceOnItsWay.get(id);
    void once(() => (file ? send(file) : check(id)));
  });
  useEffect(() => {
    if (opened) open(opened);
  }, [opened]);

  // Send waits for the upload, but not for the check.
  return { state, busy: state === "saving", select, retry };
}

export type OwnEvidence = ReturnType<typeof useOwnEvidence>;
