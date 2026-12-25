import type { Locale } from "../../i18n/routing";
import type { DetailView } from "../publicCampaign";

const timeoutMs = 15_000;

/** The approved facts of a share image. image: the path of the photo or of the demo drawing. */
export interface ShareImageFacts {
  title: string;
  raised: number;
  target: number;
  image: string;
}

/**
 * Reads the public data of the campaign from the API, each time again, so the progress is not old. "not-found": the
 * campaign is not published. An error or an incomplete answer throws.
 */
export async function readFacts(id: string, locale: Locale): Promise<ShareImageFacts | "not-found"> {
  const init = { cache: "no-store", signal: AbortSignal.timeout(timeoutMs) } as const;
  const response = await fetch(`/api/campaigns/${encodeURIComponent(id)}`, init);
  if (response.status === 404) return "not-found";
  if (!response.ok) throw new Error(`The campaign gives ${response.status}`);
  const { campaign, animal } = (await response.json()) as DetailView;
  const facts = { title: campaign.name[locale], raised: campaign.raised, target: campaign.target, image: animal.image };
  const complete = facts.title && facts.image && Number.isFinite(facts.raised) && Number.isFinite(facts.target);
  if (!complete) throw new Error("The campaign is not complete");
  return facts;
}
