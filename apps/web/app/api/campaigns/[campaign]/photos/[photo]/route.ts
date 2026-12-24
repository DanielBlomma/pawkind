import { forward } from "../../../../../../lib/apiForward";
import { apiPath } from "../../../../../../lib/forwardChecks";

type Context = { params: Promise<{ campaign: string; photo: string }> };

/** The photo of a published campaign for everyone (GET /campaigns/{id}/photos/{photo_id} of the API, B-66). */
export async function GET(request: Request, { params }: Context) {
  const { campaign, photo } = await params;
  return forward(request, apiPath("campaigns", campaign, "photos", photo));
}
