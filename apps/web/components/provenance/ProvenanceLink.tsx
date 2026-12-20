import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";

/**
 * The link to the AI and approval history of a campaign (B-32), only for its shelter members and the moderator. With
 * name (the moderation queue), the link text has the campaign name. Else the card heading (heading) describes it.
 */
export function ProvenanceLink({ id, name, heading }: { id: string; name?: string; heading?: string }) {
  const t = useTranslations("Provenance");
  return (
    <p>
      <Link href={`/provenance/${encodeURIComponent(id)}`} className="pk-link draft-link" aria-describedby={heading}>
        {name ? t("moderationLink", { name }) : t("link")}
      </Link>
    </p>
  );
}
