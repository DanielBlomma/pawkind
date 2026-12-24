import type { Dispatch, SetStateAction } from "react";

import type { FactsInput } from "../../lib/newCampaign";

/** The errors of one step: the field id (without "nc-") and the text, in the sequence of the fields. */
export type Errors = Record<string, string>;

export interface Photo {
  file: File;
  /** A small JPEG copy of the photo. It is the preview and the stored photo. */
  url: string;
  /** The SHA-256 of the file (B-33), or undefined when the browser cannot make it. */
  sha256?: string;
}

/** What a step gets from the form. */
export interface StepProps {
  errors: Errors;
  showErrors: (errors: Errors) => void;
  goTo: (step: number) => void;
}

/** What a field of step 2 gets from the form. */
export interface FactsProps {
  facts: FactsInput;
  /** A field changes only its own fact in the latest facts, so that a suggestion at the same time stays (B-144). */
  setFacts: Dispatch<SetStateAction<FactsInput>>;
  errors: Errors;
}
