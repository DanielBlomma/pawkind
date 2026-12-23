import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";

/** The link to the page "My animals" of a logged-in donor (B-119). */
export function MyAnimalsLink() {
  const t = useTranslations("Donor");
  return (
    <p>
      <Link href="/my-animals" className="pk-link campaign-text-link">
        {t("myAnimalsLink")}
      </Link>
    </p>
  );
}
