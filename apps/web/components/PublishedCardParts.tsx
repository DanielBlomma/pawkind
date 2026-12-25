import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Animal } from "../lib/demoTypes";
import type { ShelterDonations } from "../lib/shelterApi";
import { DemoCardUpdates } from "./demo/DemoCardUpdates";
import { Donations } from "./Donations";
import { ProvenanceLink } from "./provenance/ProvenanceLink";
import { ShareKit } from "./shareKit/ShareKit";

type Props = { id: string; animal: Animal; donations?: ShelterDonations; query: string };

/**
 * The parts of a published campaign card: the donations of the API, "Write update", the sent demo updates and the
 * Share kit (B-139), with the demo drawing of the animal. A Draft has none of them. With no data (the API does not
 * answer), the card has no donations; the dashboard shows the error.
 * Only the own dashboard links to the AI and approval history (B-32): the demo has no login, so the history page gives
 * it no access.
 */
export function PublishedCardParts({ id, animal, donations, query }: Props) {
  const t = useTranslations();
  return (
    <>
      {donations && <Donations data={donations} />}
      {/* The card heading describes the link, so a screen reader says which campaign "Write update" is for. */}
      <Link href={`/campaigns/${id}/update${query}`} className="pk-button pk-button--secondary" aria-describedby={`card-${id}`}>
        {t("Shelter.writeUpdate")}
      </Link>
      <DemoCardUpdates id={id} />
      {query === "?dashboard=own" && <ProvenanceLink id={id} heading={`card-${id}`} />}
      <ShareKit
        id={id}
        heading={`card-${id}`}
        animal={animal.name}
        picture={t("Campaign.imageAlt", { species: animal.species, animal: animal.name })}
      />
    </>
  );
}
