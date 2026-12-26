import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { Errors } from "./types";

/** The step, the errors and the focus of the new campaign form. */
export function useSteps(first = 1) {
  const heading = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(first);
  const [errors, setErrors] = useState<Errors>({});

  /** Shows the errors and moves the focus to the summary. */
  function showErrors(next: Errors) {
    flushSync(() => setErrors(next));
    summary.current?.focus();
  }

  /** Moves the focus to the heading, so a screen reader says "Step X of 3". */
  function goTo(next: number) {
    flushSync(() => {
      setErrors({});
      setStep(next);
    });
    heading.current?.focus();
  }

  return { heading, summary, step, errors, setErrors, showErrors, goTo };
}
