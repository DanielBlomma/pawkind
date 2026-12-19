import { draftPartNames } from "./draftParts";
import { newCampaignSpecies } from "./newCampaign";
import type { OwnCampaign } from "./ownCampaign";

type Data = Record<string, unknown>;

const statuses: readonly unknown[] = ["draft", "in_review", "published", "rejected"];
const isData = (value: unknown): value is Data => typeof value === "object" && value !== null;
const texts = (data: Data, keys: readonly string[]) => keys.every((key) => typeof data[key] === "string");

function isFacts(facts: unknown) {
  if (!isData(facts) || !isData(facts.evidence)) return false;
  const species: readonly unknown[] = newCampaignSpecies;
  const known = texts(facts, ["animal_name", "age", "care_need"]) && species.includes(facts.species);
  return known && typeof facts.target === "number" && texts(facts.evidence, ["name", "type"]);
}

function isRevision(revision: unknown) {
  if (!isData(revision) || !isData(revision.parts)) return false;
  return Number.isInteger(revision.number) && texts(revision, ["created_at"]) && texts(revision.parts, draftPartNames);
}

/** True only for a complete campaign of the API (B-22), so that a bad answer is an error and never reaches the editor. */
export function isOwnCampaign(value: unknown): value is OwnCampaign {
  if (!isData(value) || !texts(value, ["id", "created_at"])) return false;
  const known = statuses.includes(value.status) && (value.locale === "en" || value.locale === "ms");
  return known && isFacts(value.facts) && isRevision(value.revision);
}
