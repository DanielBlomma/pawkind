import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

type Props = { group: "sent" | "shelters" | "campaigns" | "reported"; count: number; children: ReactNode };

/** One group of the review queue with its heading. An empty group does not show. */
export function QueueGroup({ group, count, children }: Props) {
  const t = useTranslations("Moderation");
  if (count === 0) return null;
  return (
    <section aria-labelledby={`moderation-${group}`}>
      <h2 id={`moderation-${group}`}>{t(`${group}Title`)}</h2>
      <ul className="moderation-list">{children}</ul>
    </section>
  );
}
