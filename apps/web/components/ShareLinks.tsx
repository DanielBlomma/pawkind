import { useTranslations } from "next-intl";

/** Plain share links for WhatsApp, Facebook and X: no script, pixel or SDK of a social network. */
export function ShareLinks({ text, url }: { text: string; url: string }) {
  const t = useTranslations("Donate");
  const encodedUrl = encodeURIComponent(url);
  const links = [
    [t("shareOnWhatsApp"), `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`],
    [t("shareOnFacebook"), `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`],
    [t("shareOnX"), `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodedUrl}`],
  ] as const;
  return (
    <ul>
      {links.map(([name, href]) => (
        // noreferrer: the receipt URL has the receipt reference, so the social network must not get it.
        <li key={href}>
          <a href={href} rel="noreferrer" className="pk-link campaign-text-link" data-visit="share">
            {name}
          </a>
        </li>
      ))}
    </ul>
  );
}
