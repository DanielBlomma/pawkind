import { forward } from "../../../../../../lib/apiForward";
import { apiPath } from "../../../../../../lib/forwardChecks";

type Context = { params: Promise<{ campaign: string }> };

/** The evidence file of a campaign, only for the moderator (GET /moderation/campaigns/{id}/evidence of the API, B-156). */
export async function GET(request: Request, { params }: Context) {
  const { campaign } = await params;
  return forward(request, apiPath("moderation", "campaigns", campaign, "evidence"));
}
