"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";

import type { Locale } from "../i18n/routing";
import { useDemoStore } from "../lib/demo/useDemoStore";
import { updateList, type ShownUpdate } from "../lib/updateList";
import { UpdateItem } from "./UpdateItem";

/** The updates of the campaign page: the fixture updates and the demo updates that the demo moderator published. */
export function CampaignUpdates({ campaignId, fixture }: { campaignId: string; fixture: ShownUpdate[] }) {
  const t = useTranslations("Campaign");
  // The server has no localStorage, so it renders only the fixture updates. The browser then adds the others.
  const demo = useDemoStore();
  const page = useLocale() as Locale;
  const updates = useMemo(() => {
    const published = demo?.updates.filter((update) => update.status === "published") ?? [];
    return updateList(fixture, published, campaignId, page);
  }, [fixture, demo, campaignId, page]);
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
