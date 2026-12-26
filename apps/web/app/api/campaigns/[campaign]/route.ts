import { fetchCampaign } from "../../../../lib/campaignApi";

type Context = { params: Promise<{ campaign: string }> };

const headers = { "Cache-Control": "no-store" };

/**
 * The public data of a published campaign, read again for each share image (B-143). 404: not published or unknown.
 * 502: the API does not answer.
 */
export async function GET(_request: Request, { params }: Context) {
  const view = await fetchCampaign((await params).campaign);
  if (view === "not-found") return Response.json({ detail: "Not found" }, { status: 404, headers });
  if (view === null) return Response.json({ detail: "The API does not answer" }, { status: 502, headers });
  return Response.json(view, { headers });
}
