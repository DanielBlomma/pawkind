import type { ReactNode } from "react";

/** The values of a message with the name of an item: only the name gets lang, its language when the page has another one (#3389). */
export const itemName = (name: string, lang?: string) => ({
  name,
  n: (chunks: ReactNode) => <span lang={lang}>{chunks}</span>,
});
