import { forward } from "../../../../../../../lib/apiForward";
import { apiPath } from "../../../../../../../lib/forwardChecks";

type Context = { params: Promise<{ shelter: string; campaign: string }> };

/** Upload a photo of a campaign of the own shelter (POST .../campaigns/{id}/photos of the API, B-23, B-66). */
export async function POST(request: Request, { params }: Context) {
  const { shelter, campaign } = await params;
  return forward(request, apiPath("shelters", shelter, "campaigns", campaign, "photos"));
}
