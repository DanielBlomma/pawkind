import { forward } from "../../../../../../../../lib/apiForward";
import { apiPath } from "../../../../../../../../lib/forwardChecks";

type Context = { params: Promise<{ shelter: string; campaign: string }> };

/** Tells the draft page if the API has the evidence file (GET .../campaigns/{id}/evidence/status of the API, B-156). */
export async function GET(request: Request, { params }: Context) {
  const { shelter, campaign } = await params;
  return forward(request, apiPath("shelters", shelter, "campaigns", campaign, "evidence", "status"));
}
