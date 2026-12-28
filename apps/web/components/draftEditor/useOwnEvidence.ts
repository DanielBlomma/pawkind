import { useEffect, useEffectEvent, useState, type RefObject } from "react";

import { evidenceFileError } from "../../lib/evidenceFile";
import { evidenceOnItsWay } from "../../lib/evidenceOnItsWay";
import type { OwnCampaign } from "../../lib/ownCampaign";
import { evidenceStatus, uploadEvidence, type EvidenceState } from "../../lib/ownEvidence";
import { useDashboard } from "../DashboardContext";
import { useOnce } from "./useOnce";

/**
 * The evidence file of a campaign of the API (B-156). When the editor opens the campaign (opened), it sends the file of the
 * form, or asks if the API has a file. saveNow makes the campaign (newest) of a draft of the tab before the upload.
 */
export function useOwnEvidence(opened: string | undefined, newest: RefObject<OwnCampaign | undefined>, saveNow: () => Promise<boolean>) {
  const { shelterId } = useDashboard();
  const [state, setState] = useState<EvidenceState>(opened ? "checking" : "missing");
  const [waiting, setWaiting] = useState<File>();
  const { once } = useOnce();

  const send = (file: File) =>
    once(async () => {
      setWaiting(file);
      setState("saving");
      if (!newest.current) await saveNow();
      setState(newest.current ? await uploadEvidence(shelterId, newest.current.id, file) : "unknown");
      return false;
    });

  const check = (id: string) =>
    once(async () => {
      setState("checking");
      setState(await evidenceStatus(shelterId, id));
      return false;
    });

  function select(file: File) {
    const error = evidenceFileError(file);
    if (error) setState(error);
    else void send(file);
  }

  const start = (file?: File) => void (file ? send(file) : opened && check(opened));
  const open = useEffectEvent((id = "") => start(evidenceOnItsWay.get(id)));
  useEffect(() => open(opened), [opened]);

  // Send waits for the upload, but not for the check.
  return { state, busy: state === "saving", select, retry: () => start(waiting) };
}

export type OwnEvidence = ReturnType<typeof useOwnEvidence>;
