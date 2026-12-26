import type { ReactNode } from "react";

/**
 * The tag <n> around a campaign name in a message: only the name gets lang, its language when the page has another one
 * (#3389). A name in the language of the page is plain text.
 */
export const nameLang = (lang?: string) => ({
  n: (chunks: ReactNode) => (lang ? <span lang={lang}>{chunks}</span> : chunks),
});
