import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { DemoUpdate } from "../../lib/demo/demoTypes";
import { otherLang } from "../../lib/otherLang";
import { dashboardCampaigns, demoShelter } from "../../lib/shelterDashboard";
import { DecisionForm } from "../moderation/DecisionForm";
import type { Done } from "../moderation/DecisionResult";
import { UpdateItem } from "../UpdateItem";

/** An update that the demo shelter sent: its campaign and shelter, the update as donors will see it, and the decision. */
export function SentUpdate({ update, onDone }: { update: DemoUpdate; onDone: (done: Done) => void }) {
  const t = useTranslations("Moderation");
  const page = useLocale() as Locale;
  const campaign = dashboardCampaigns.find((item) => item.id === update.campaignId);
  const name = t("updateName", { campaign: campaign?.name[page] ?? update.campaignId });
  return (
    <li className="pk-card moderation-item">
      <h3>{name}</h3>
      <p className="moderation-type">{t("type.update")}</p>
      <dl className="moderation-facts">
        <dt>{t("shelter")}</dt>
        <dd>{demoShelter.name}</dd>
      </dl>
      <ol className="campaign-updates">
        <UpdateItem update={{ ...update, lang: otherLang(update.locale, page) }} />
      </ol>
      <DecisionForm kind="update" id={update.id} name={name} onDone={onDone} />
    </li>
  );
}
