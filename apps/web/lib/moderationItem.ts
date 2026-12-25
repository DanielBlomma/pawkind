import type { Locale } from "../i18n/routing";
import type { DecisionResult } from "./decisionErrors";
import type { Action, Kind, LocalText } from "./moderation";

/** The items of the queue controls. An update is only in the demo queue (#3517): the API has no review of an update. */
export type ItemKind = Kind | "update";

/** A decision in the demo queue. It never sends a request (#3112). */
export type DemoDecide = (kind: ItemKind, id: string, action: Action, reason?: string, cause?: string) => Promise<DecisionResult>;

/** The language of the text that localText gives, when it is not the language of the page (#3389), else undefined. */
export function textLang(text: LocalText, page: Locale): string | undefined {
  if (!text || text[page] !== undefined) return undefined;
  return text.en !== undefined ? "en" : Object.keys(text)[0];
}
