"use client";

import { useTranslations } from "next-intl";
import { useMemo, useSyncExternalStore } from "react";

import { parseUpdates, readStoredUpdates } from "../lib/campaignUpdates";
import { updateList, type ShownUpdate } from "../lib/updateList";
import { UpdateItem } from "./UpdateItem";

// The updates change only on the update page, so the campaign page reads them once and does not listen.
const subscribe = () => () => {};

/** The updates of the campaign page: the fixture updates and the updates that the shelter published in this tab. */
export function CampaignUpdates({ campaignId, fixture }: { campaignId: string; fixture: ShownUpdate[] }) {
  const t = useTranslations("Campaign");
  // The server has no sessionStorage, so it renders only the fixture updates. The browser then adds the others.
  const stored = useSyncExternalStore(subscribe, readStoredUpdates, () => null);
  const updates = useMemo(() => updateList(fixture, parseUpdates(stored), campaignId), [fixture, stored, campaignId]);
  return (
    <div className="pk-card">
      <h2 id="updates">{t("updatesTitle")}</h2>
      {updates.length === 0 ? (
        <p>{t("noUpdates")}</p>
      ) : (
        <ol className="campaign-updates">
          {updates.map(({ key, ...update }) => (
            <UpdateItem key={key} update={update} />
          ))}
        </ol>
      )}
    </div>
  );
}
