"use client";

import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { resetDemo } from "../../lib/demo/demoStore";
import { useHydrated } from "../../lib/useHydrated";

/** "Reset demo" removes all data of the demo store in this browser, so the demo shows its start state (#3517). onReset: after the reset. */
export function DemoReset({ onReset }: { onReset?: () => void }) {
  const t = useTranslations("Shelter");
  const hydrated = useHydrated();
  const [message, setMessage] = useState<"resetDone" | "resetError" | null>(null);
  function reset() {
    resetDemo().then(
      () => {
        setMessage("resetDone");
        onReset?.();
      },
      () => setMessage("resetError"),
    );
  }
  return (
    <div className="demo-reset">
      <p id="demo-reset-hint">{t("resetHint")}</p>
      <Button variant="secondary" onClick={reset} disabled={!hydrated} aria-describedby="demo-reset-hint">
        {t("reset")}
      </Button>
      {message && <p role="status">{t(message)}</p>}
    </div>
  );
}
