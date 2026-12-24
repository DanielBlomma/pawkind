import { sql } from "../b28/db";

const job = `FROM workflow_runs w JOIN campaigns c ON w.idempotency_key = 'campaign_translation:' || c.id WHERE c.slug = :slug`;

/** The state of the translation job of the campaign and the error code of its translation (B-66). */
export const translationJob = (slug: string) => sql(`SELECT w.state, w.data->'translation'->>'error' ${job}`, { slug });

/** Removes the photos of the campaign from the database, as after a failed upload: the campaign has no photo. */
export const removePhotos = (slug: string) =>
  sql("DELETE FROM media_assets m USING campaigns c WHERE m.campaign_id = c.id AND c.slug = :slug", { slug });

export type Texts = { name: string; purpose: string; story: string };

/** Saves a translation as the worker does after its checks (B-66): the texts in the other language, a job without an error. */
export function setTranslation(slug: string, other: "en" | "ms", translated: Texts) {
  const add = (column: string) => `${column} = ${column} || jsonb_build_object('${other}', CAST(:${column} AS text))`;
  sql(`UPDATE campaigns SET ${["name", "purpose", "story"].map(add).join(", ")} WHERE slug = :slug`, { slug, ...translated });
  const done = `data = w.data || CAST('{"translation": {"error": null}}' AS jsonb)`;
  sql(`UPDATE workflow_runs w SET state = 'succeeded', ${done} FROM campaigns c WHERE w.idempotency_key = 'campaign_translation:' || c.id AND c.slug = :slug`, { slug });
}
