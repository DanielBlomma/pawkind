import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useRouter } from "../../i18n/navigation";
import { useDashboard } from "../DashboardContext";
import { PhotoField } from "./PhotoField";
import { PlaceField } from "./PlaceField";
import type { OwnPhoto } from "./useOwnPhoto";

/** The send of a campaign of the API (B-22, B-66), from useOwnEditor. */
export type OwnPublish = { publish: (place?: string) => Promise<boolean>; busy: boolean; id?: string; placed: boolean; photo: OwnPhoto };

/**
 * "Send to the moderator" after the preview. The place select shows only when the shelter has no place, and the photo
 * field only when the campaign has no photo (#2215). The API checks the campaign; a missing part keeps it a draft.
 */
export function OwnSend({ own, onBack }: { own: OwnPublish; onBack: () => void }) {
  const t = useTranslations("DraftEditor");
  const router = useRouter();
  const { href, review } = useDashboard();
  const [place, setPlace] = useState("");
  const [sent, setSent] = useState(false);
  const busy = own.busy || own.photo.busy || sent;

  async function send() {
    if (!(await own.publish(place || undefined))) return;
    setSent(true);
    router.push(href);
  }

  return (
    <>
      {!review?.shelter_place && !own.placed && <PlaceField value={place} onChange={setPlace} disabled={busy} />}
      {!own.photo.path && own.id && <PhotoField photo={own.photo} campaignId={own.id} disabled={busy} />}
      <div className="new-campaign-actions">
        <Button onClick={send} disabled={busy}>
          {t("send")}
        </Button>
        <Button variant="secondary" onClick={onBack} disabled={busy}>
          {t("backToEdit")}
        </Button>
      </div>
    </>
  );
}
