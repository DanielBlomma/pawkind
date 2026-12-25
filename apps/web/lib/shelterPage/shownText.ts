import type { Locale } from "../../i18n/routing";
import { originalLang, type TextSource } from "../translationState";

export type Shown<T> = { value: T; source: TextSource; lang: Locale | undefined };

/**
 * What a visitor of the shelter page reads (B-148): the automatic translation when the page is in the other language
 * and a translation exists, else the original. source is for the TranslationNote. lang is the language of the value
 * when it is not the page language (#3389).
 */
export function shownText<T>(original: T, translation: T | null, locale: Locale | null, page: Locale): Shown<T> {
  const translated = locale !== null && locale !== page && translation !== null;
  const source = { original_locale: locale, translated };
  return { value: translated ? translation : original, source, lang: originalLang(source, page) };
}
