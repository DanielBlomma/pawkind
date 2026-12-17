import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";

import en from "../../messages/en.json";
import ms from "../../messages/ms.json";

const messages = { en, ms };

/** Renders a node with the messages of the locale. */
export function renderIn(locale: "en" | "ms", node: ReactNode) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {node}
    </NextIntlClientProvider>,
  );
}

/** The text of an element. Testing Library gives the no-break space of formatMoney as it is. */
export const text = (element: Element) => element.textContent?.replace(/\u00a0/g, " ");
