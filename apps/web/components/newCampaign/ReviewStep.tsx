import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import Image from "next/image";
import type { FormEvent } from "react";

import type { FactsInput } from "../../lib/newCampaign";
import { draftOf } from "../../lib/newCampaignDraft";
import { ReviewList } from "./ReviewList";
import type { Photo } from "./types";
import { useSaveDraft } from "./useSaveDraft";

/** Step 3: the photo and all facts, then Save as draft. */
export function ReviewStep({ photo, facts, goTo }: { photo: Photo; facts: FactsInput; goTo: (step: number) => void }) {
  const t = useTranslations("NewCampaign");
  const own = useTranslations("OwnCampaign");
  const { save, savingNow, failed } = useSaveDraft();
  const draft = draftOf(photo.url, facts);
  if (!draft) return null;

  function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft && facts.evidence) save(draft, facts.evidence.type);
  }

  return (
    <form onSubmit={onSave} noValidate>
      <p>{t("reviewIntro")}</p>
      <Image className="new-campaign-photo" src={photo.url} alt={t("photoAlt", { animal: draft.animalName })} width={640} height={480} unoptimized />
      <ReviewList draft={draft} />
      {failed ? (
        <StatusMessage tone="danger" title={failed === "storage" ? t("saveError") : own(failed)} className="donate-error" />
      ) : null}
      <div className="new-campaign-actions">
        <Button type="submit" disabled={savingNow}>
          {t("save")}
        </Button>
        {/* Back is closed during a save, because a new step 3 has a new guard. */}
        <Button variant="secondary" onClick={() => goTo(2)} disabled={savingNow}>
          {t("back")}
        </Button>
      </div>
    </form>
  );
}
