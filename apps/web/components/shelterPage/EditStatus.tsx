import { useTranslations } from "next-intl";

import type { CardStatus } from "../../lib/shelterPage/cardSaver";

const errors: (CardStatus | null)[] = ["refused", "photoRefused", "photoPixels", "forbidden", "tooMany", "unavailable"];

/** The status line of a change: Saving, Saved, or a clear error in words (not only a colour). */
export function EditStatus({ id, status }: { id: string; status: CardStatus | null }) {
  const t = useTranslations("ShelterEdit");
  return (
    <p id={id} role="status" className="edit-status" data-error={errors.includes(status)}>
      {status && t(status)}
    </p>
  );
}
