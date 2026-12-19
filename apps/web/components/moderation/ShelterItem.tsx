import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { dayOf, type QueueShelter } from "../../lib/moderation";
import type { Done } from "./DecisionResult";
import { DecisionForm } from "./DecisionForm";
import { HistoryLink } from "./HistoryLink";

/** A new shelter that waits for review: its type, the data of its sign-up as evidence, and the decision. */
export function ShelterItem({ shelter, onDone }: { shelter: QueueShelter; onDone: (done: Done) => void }) {
  const t = useTranslations("Moderation");
  const locale = useLocale() as Locale;
  return (
    <li className="pk-card moderation-item">
      <h3>{shelter.name}</h3>
      <p className="moderation-type">{t("type.shelter")}</p>
      <h4>{t("evidenceTitle")}</h4>
      <dl className="moderation-facts">
        <dt>{t("email")}</dt>
        <dd>{shelter.email ?? t("noEmail")}</dd>
        <dt>{t("signedUp")}</dt>
        <dd>{dayOf(shelter.signed_up_at, locale)}</dd>
      </dl>
      <HistoryLink kind="shelter" id={shelter.id} name={shelter.name} />
      <DecisionForm kind="shelter" id={shelter.id} name={shelter.name} onDone={onDone} />
    </li>
  );
}
