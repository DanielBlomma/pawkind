import { TextField } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import type { InputHTMLAttributes } from "react";

import { factMaxLength } from "../../lib/newCampaign";
import type { FactsProps } from "./types";

interface Props extends FactsProps {
  name: "animalName" | "age" | "careNeed" | "target";
  hint?: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  className?: string;
  /** A free text field gets the browser spell check, with the language of its text (B-124). */
  spellCheck?: boolean;
  lang?: string;
}

/** A text field of step 2. Its label is the message <name>Label. A text fact keeps the length limit of the API. */
export function FactField({ name, facts, setFacts, errors, ...props }: Props) {
  const t = useTranslations("NewCampaign");
  return (
    <TextField
      id={`nc-${name}`}
      label={t(`${name}Label`)}
      autoComplete="off"
      maxLength={name === "target" ? undefined : factMaxLength[name]}
      value={facts[name]}
      onChange={(event) => {
        const value = event.target.value;
        setFacts((current) => ({ ...current, [name]: value }));
      }}
      error={errors[name]}
      {...props}
    />
  );
}
