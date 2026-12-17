"use client";

import { Button, FieldError, Radio, StatusMessage, TextField } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useRef, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { flushSync } from "react-dom";

import { Link, useRouter } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import { parseAmount } from "../lib/donation";
import { formatMoney } from "../lib/money";
import {
  checkFacts,
  isEvidenceFile,
  isPhotoFile,
  newCampaignSpecies,
  photoDataUrl,
  saveNewCampaign,
  targetLimits,
  type FactsInput,
} from "../lib/newCampaign";

type Step = 1 | 2 | 3;

/** The errors of one step: the id of the field and the text, in the sequence of the fields. */
type Errors = Record<string, string>;

interface Photo {
  file: File;
  /** A small JPEG copy of the photo. It is the preview and the stored photo. */
  url: string;
}

const emptyFacts: FactsInput = { animalName: "", species: "", age: "", careNeed: "", target: "", evidence: null };

/**
 * The 3-step campaign creation of a shelter (screen 5): 1 photo, 2 verified facts, 3 review.
 * All data is React state of this one page, so Back keeps it, also the files. Save keeps the campaign as a Draft in the tab.
 */
export function NewCampaignForm() {
  const t = useTranslations("NewCampaign");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<Step>(1);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [facts, setFacts] = useState<FactsInput>(emptyFacts);
  const [errors, setErrors] = useState<Errors>({});
  const [saveFailed, setSaveFailed] = useState(false);
  /** True while the browser reads the selected photo. */
  const [reading, setReading] = useState(false);
  const photoRequest = useRef(0);
  /** True from the start of a save. A ref, because two fast clicks come before React renders again. */
  const saving = useRef(false);
  const [savingNow, setSavingNow] = useState(false);

  const limits = { min: formatMoney(targetLimits.min, locale), max: formatMoney(targetLimits.max, locale) };

  /** Shows the error summary and moves the focus to it, so a screen reader says all errors (GOV.UK pattern). */
  function showErrors(next: Errors) {
    flushSync(() => setErrors(next));
    summaryRef.current?.focus();
  }

  /** Goes to a step and moves the focus to its heading, so a screen reader says "Step X of 3". */
  function goTo(next: Step) {
    flushSync(() => {
      setErrors({});
      setSaveFailed(false);
      setStep(next);
    });
    headingRef.current?.focus();
  }

  async function onPhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // No file means that the shelter closed the file dialog. The photo that it selected before stays.
    if (!file) return;
    // Only the last selection counts. A slow read of an earlier photo must not replace it.
    const request = ++photoRequest.current;
    setPhoto(null);
    setReading(true);
    try {
      if (!isPhotoFile(file)) throw new Error("Not a photo");
      const url = await photoDataUrl(file);
      if (request !== photoRequest.current) return;
      setPhoto({ file, url });
      setErrors({});
    } catch {
      if (request !== photoRequest.current) return;
      setErrors({ photo: t("errors.photoType") });
    }
    setReading(false);
  }

  function onPhotoSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reading) return;
    if (photo) goTo(2);
    else showErrors({ photo: errors.photo ?? t("errors.photoRequired") });
  }

  function onFactsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = checkFacts(facts);
    const next: Errors = {};
    if (found.animalName) next.animalName = t("errors.animalNameRequired");
    if (found.species) next.species = t("errors.speciesRequired");
    if (found.careNeed) next.careNeed = t("errors.careNeedRequired");
    if (found.target) next.target = t(`errors.target.${found.target}`, limits);
    if (found.evidence) next.evidence = t(`errors.evidence.${found.evidence}`);
    if (Object.keys(next).length === 0) goTo(3);
    else showErrors(next);
  }

  function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = parseAmount(facts.target, targetLimits);
    if (saving.current || !photo || !facts.evidence || facts.species === "" || "error" in target) return;
    // One Save makes one Draft. The guard stays set after a save, until the dashboard opens.
    saving.current = true;
    setSavingNow(true);
    try {
      saveNewCampaign({
        animalName: facts.animalName.trim(),
        species: facts.species,
        age: facts.age.trim(),
        careNeed: facts.careNeed.trim(),
        target: target.amount,
        evidenceName: facts.evidence.name,
        photo: photo.url,
      });
    } catch {
      // The Draft is not kept, so the shelter can try Save again.
      saving.current = false;
      setSavingNow(false);
      setSaveFailed(true);
      return;
    }
    router.push("/shelters");
  }

  const set = (key: "animalName" | "age" | "careNeed" | "target") => (event: ChangeEvent<HTMLInputElement>) =>
    setFacts({ ...facts, [key]: event.target.value });

  const titles: Record<Step, string> = { 1: t("photoTitle"), 2: t("factsTitle"), 3: t("reviewTitle") };
  const errorList = Object.entries(errors);

  return (
    <div className="new-campaign">
      {errorList.length > 0 ? (
        <div ref={summaryRef} tabIndex={-1} className="new-campaign-summary">
          <StatusMessage tone="danger" title={t("errorSummary")}>
            <ul>
              {errorList.map(([field, text]) => (
                <li key={field}>
                  <a href={`#nc-${field}`} className="pk-link">
                    {text}
                  </a>
                </li>
              ))}
            </ul>
          </StatusMessage>
        </div>
      ) : null}
      <h1 ref={headingRef} tabIndex={-1}>
        <span className="new-campaign-step">{t("stepCount", { step })}</span> {titles[step]}
      </h1>

      {step === 1 ? (
        <form onSubmit={onPhotoSubmit} noValidate>
          <FileField id="photo" label={t("photoLabel")} hint={t("photoHint")} error={errors.photo} selected={photo?.file.name}>
            {(describedBy) => (
              <input
                id="nc-photo"
                type="file"
                accept="image/*"
                className="pk-input new-campaign-file"
                aria-describedby={describedBy}
                aria-invalid={errors.photo ? true : undefined}
                onChange={onPhotoChange}
              />
            )}
          </FileField>
          {photo ? (
            <Image className="new-campaign-photo" src={photo.url} alt={t("photoPreview")} width={640} height={480} unoptimized />
          ) : null}
          <div className="new-campaign-actions">
            <Button type="submit" disabled={reading}>
              {t("continue")}
            </Button>
            <Link href="/shelters" className="pk-button pk-button--secondary">
              {t("cancel")}
            </Link>
          </div>
        </form>
      ) : null}

      {step === 2 ? (
        <form onSubmit={onFactsSubmit} noValidate>
          <TextField
            id="nc-animalName"
            label={t("animalNameLabel")}
            autoComplete="off"
            value={facts.animalName}
            onChange={set("animalName")}
            error={errors.animalName}
          />
          <fieldset className="pk-fieldset" aria-describedby={errors.species ? "nc-species-error" : undefined}>
            <legend className="pk-legend">{t("speciesLegend")}</legend>
            {errors.species ? <FieldError id="nc-species-error">{errors.species}</FieldError> : null}
            {newCampaignSpecies.map((species, index) => (
              <Radio
                key={species}
                id={index === 0 ? "nc-species" : undefined}
                name="species"
                value={species}
                checked={facts.species === species}
                onChange={() => setFacts({ ...facts, species })}
                label={t(`species.${species}`)}
              />
            ))}
          </fieldset>
          <TextField id="nc-age" label={t("ageLabel")} hint={t("ageHint")} autoComplete="off" value={facts.age} onChange={set("age")} />
          <TextField
            id="nc-careNeed"
            label={t("careNeedLabel")}
            hint={t("careNeedHint")}
            autoComplete="off"
            value={facts.careNeed}
            onChange={set("careNeed")}
            error={errors.careNeed}
          />
          <TextField
            id="nc-target"
            label={t("targetLabel")}
            hint={t("targetHint", limits)}
            inputMode="decimal"
            autoComplete="off"
            value={facts.target}
            onChange={set("target")}
            error={errors.target}
            className="new-campaign-target"
          />
          <FileField
            id="evidence"
            label={t("evidenceLabel")}
            hint={t("evidenceHint")}
            error={errors.evidence}
            // A file that the step does not accept is not kept: the field shows only its error.
            selected={facts.evidence && isEvidenceFile(facts.evidence) ? facts.evidence.name : undefined}
          >
            {(describedBy) => (
              <input
                id="nc-evidence"
                type="file"
                accept="image/*,application/pdf"
                className="pk-input new-campaign-file"
                aria-describedby={describedBy}
                aria-invalid={errors.evidence ? true : undefined}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  // No file means that the shelter closed the file dialog. The file that it selected before stays.
                  if (file) setFacts({ ...facts, evidence: file });
                }}
              />
            )}
          </FileField>
          <div className="new-campaign-actions">
            <Button type="submit">{t("continue")}</Button>
            <Button variant="secondary" onClick={() => goTo(1)}>
              {t("back")}
            </Button>
          </div>
        </form>
      ) : null}

      {step === 3 && photo ? (
        <form onSubmit={onSave} noValidate>
          <p>{t("reviewIntro")}</p>
          <Image
            className="new-campaign-photo"
            src={photo.url}
            alt={t("photoAlt", { animal: facts.animalName.trim() })}
            width={640}
            height={480}
            unoptimized
          />
          <dl className="donate-summary">
            <Row term={t("animalNameLabel")}>{facts.animalName.trim()}</Row>
            <Row term={t("speciesLegend")}>{facts.species ? t(`species.${facts.species}`) : null}</Row>
            <Row term={t("ageTerm")}>{facts.age.trim() || t("notProvided")}</Row>
            <Row term={t("careNeedLabel")}>{facts.careNeed.trim()}</Row>
            <Row term={t("targetTerm")}>{formatMoney(Number(parseTarget(facts.target)), locale)}</Row>
            <Row term={t("evidenceLabel")}>{facts.evidence?.name}</Row>
          </dl>
          {saveFailed ? <StatusMessage tone="danger" title={t("saveError")} className="donate-error" /> : null}
          <div className="new-campaign-actions">
            <Button type="submit" disabled={savingNow}>
              {t("save")}
            </Button>
            <Button variant="secondary" onClick={() => goTo(2)}>
              {t("back")}
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

function parseTarget(text: string): number {
  const target = parseAmount(text, targetLimits);
  return "amount" in target ? target.amount : 0;
}

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * A native file input with its label, hint, error and the name of the selected file.
 * The browser cannot put a file back into a new file input, so after Back a text gives the name of the kept file.
 */
function FileField({
  id,
  label,
  hint,
  error,
  selected,
  children,
}: {
  id: string;
  label: string;
  hint: string;
  error?: string;
  selected?: string;
  children: (describedBy: string) => ReactNode;
}) {
  const t = useTranslations("NewCampaign");
  const describedBy = [`nc-${id}-hint`, error ? `nc-${id}-error` : "", selected ? `nc-${id}-selected` : ""].filter(Boolean).join(" ");
  return (
    <div className="pk-field">
      <label className="pk-label" htmlFor={`nc-${id}`}>
        {label}
      </label>
      <span id={`nc-${id}-hint`} className="pk-hint">
        {hint}
      </span>
      {error ? <FieldError id={`nc-${id}-error`}>{error}</FieldError> : null}
      {children(describedBy)}
      {selected ? (
        <span id={`nc-${id}-selected`} className="new-campaign-selected">
          {t("selectedFile", { name: selected })}
        </span>
      ) : null}
    </div>
  );
}
