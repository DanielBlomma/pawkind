import { expect } from "@playwright/test";

import type { Loc } from "../b19/login";
import { sql } from "../b28/db";

/** The languages of the name, the story and the purpose of the campaign in the database. */
export function storedLanguages(id: string) {
  const keys = (column: string) => `(SELECT array_agg(k ORDER BY k) FROM jsonb_object_keys(${column}) k)`;
  return sql(`SELECT ${["name", "story", "purpose"].map(keys).join(", ")} FROM campaigns WHERE slug = :slug`, { slug: id });
}

/** The campaign keeps only the text of the shelter: no translation was saved. */
export const onlyOriginal = (id: string, locale: Loc) => expect(storedLanguages(id)).toEqual([[[locale], [locale], [locale]]]);
