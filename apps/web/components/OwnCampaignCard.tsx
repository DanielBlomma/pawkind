import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { OwnCampaign } from "../lib/ownCampaign";
import { ownStatusKey } from "../lib/ownCampaignMap";
import { ProvenanceLink } from "./provenance/ProvenanceLink";
import { ShareKit } from "./shareKit/ShareKit";

/**
 * One campaign of an approved own shelter in the API (B-22), with the title of its newest revision and its status in
 * words (#2126). Only a draft has "Edit draft", and only a published campaign has the Share kit (B-139). The API keeps
 * no photo before B-23 (#2715), so the card has none.
 */
export function OwnCampaignCard({ campaign }: { campaign: OwnCampaign }) {
  const t = useTranslations();
  const { id, status, facts, revision } = campaign;
  const key = ownStatusKey[status];
  const headingId = `own-campaign-${id}`;
  return (
    <li className="pk-card browse-card shelter-card">
      <h3 id={headingId} className="browse-name">
        {revision.parts.title}
      </h3>
      <p>{t("Shelter.animal", { animal: facts.animal_name, species: t(`NewCampaign.species.${facts.species}`) })}</p>
      <p className="shelter-status">{t(`Shelter.status.${key}`)}</p>
      <p>{t(`Shelter.statusHint.${key}`)}</p>
      <p>
        {/* The link name stays short. The card heading is its description (#2363). */}
        <Link href={`/shelters/drafts/${id}?dashboard=own`} className={status === "draft" ? "pk-button pk-button--secondary" : "pk-link draft-link"} aria-describedby={headingId}>
          {t(status === "draft" ? "DraftEditor.editLink" : "DraftEditor.previewLink")}
        </Link>
      </p>
      <ProvenanceLink id={id} heading={headingId} />
      {status === "published" && <ShareKit id={id} heading={headingId} />}
    </li>
  );
}
