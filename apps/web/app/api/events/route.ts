import { clientHeaders } from "../../../lib/clientHeaders";
import { limitedBody } from "../../../lib/limitedBody";
import { forwardVisit } from "../../../lib/visitHeaders";

const kinds = ["click", "share"];
const noContent = () => new Response(null, { status: 204 });

/**
 * One anonymous visit event of the browser (components/VisitEvents.tsx) to POST /events of the API. The answer is
 * always 204, so an event never gives the visitor an error or a wait. Also a 429 of the rate limit "event" (SR-03) is
 * 204, and a body above 6 MB (B-226): the event is lost, and the visitor sees nothing.
 */
export async function POST(request: Request) {
  try {
    const { kind, campaignId, session } = await new Response(await limitedBody(request)).json();
    const visit = forwardVisit(session, request.headers);
    if (visit["X-Visit-Session"] && kinds.includes(kind) && typeof campaignId === "string") {
      await fetch(`${process.env.API_URL}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...visit, ...(await clientHeaders()) },
        body: JSON.stringify({ kind, campaign_id: campaignId }),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
    }
    return noContent();
  } catch {
    // The event is lost. Nothing waits for it.
    return noContent();
  }
}
