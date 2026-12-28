import { forward } from "../../../../../../../lib/apiForward";
import { apiPath } from "../../../../../../../lib/forwardChecks";

type Context = { params: Promise<{ shelter: string; campaign: string }> };

/** Upload the evidence file of a draft of the own shelter (PUT .../campaigns/{id}/evidence of the API, B-156). */
export async function PUT(request: Request, { params }: Context) {
  const { shelter, campaign } = await params;
  return forward(request, apiPath("shelters", shelter, "campaigns", campaign, "evidence"));
}
