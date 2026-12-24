import { newCampaignSpecies, type NewCampaignSpecies } from "./campaignSpecies";

/** The longest wait for the suggestion. After it, the form selects nothing. */
const timeoutMs = 5000;

/** The bytes of a data URL as a Blob with its type. */
function dataUrlBlob(url: string): Blob {
  const [head, data] = url.split(",");
  const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
  return new Blob([bytes], { type: head.slice(5).split(";")[0] });
}

const isSpecies = (value: unknown): value is NewCampaignSpecies => newCampaignSpecies.some((species) => species === value);

/**
 * Cat or dog for the small JPEG copy of the photo (POST /api/species/suggestion, B-144), or null: no suggestion (also
 * a low confidence, because the API cuts it), an error, or no answer in 5 s. The form shows no error for null.
 */
export async function fetchSuggestion(url: string): Promise<NewCampaignSpecies | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const body = new FormData();
    body.append("file", dataUrlBlob(url), "photo.jpg");
    const response = await fetch("/api/species/suggestion", { method: "POST", body, signal: controller.signal });
    const species = response.ok ? (await response.json())?.suggestion?.species : null;
    // An answer after the timeout does not count.
    return !controller.signal.aborted && isSpecies(species) ? species : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
