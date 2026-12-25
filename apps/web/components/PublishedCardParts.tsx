import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { ShelterDonations } from "../lib/shelterApi";
import { DemoCardUpdates } from "./demo/DemoCardUpdates";
import { Donations } from "./Donations";
import { ProvenanceLink } from "./provenance/ProvenanceLink";
import { ShareKit } from "./shareKit/ShareKit";

/**
 * The parts of a published campaign card: the donations of the API, "Write update", the sent demo updates and the
 * Share kit (B-139). A Draft
 * has none of them. With no data (the API does not answer), the card has no donations; the dashboard shows the error.
 * Only the own dashboard links to the AI and approval history (B-32): the demo has no login, so the history page gives
 * it no access.
 */
export function PublishedCardParts({ id, donations, query }: { id: string; donations?: ShelterDonations; query: string }) {
  const t = useTranslations("Shelter");
  return (
    <>
      {donations && <Donations data={donations} />}
      {/* The card heading describes the link, so a screen reader says which campaign "Write update" is for. */}
      <Link href={`/campaigns/${id}/update${query}`} className="pk-button pk-button--secondary" aria-describedby={`card-${id}`}>
        {t("writeUpdate")}
      </Link>
      <DemoCardUpdates id={id} />
      {query === "?dashboard=own" && <ProvenanceLink id={id} heading={`card-${id}`} />}
      <ShareKit id={id} heading={`card-${id}`} />
    </>
  );
}
