import { forward } from "../../../../../../../../lib/apiForward";
import { apiPath } from "../../../../../../../../lib/forwardChecks";

type Context = { params: Promise<{ shelter: string; campaign: string; photo: string }> };

/** A photo of a campaign of the own shelter, in each status, for the editor (B-23). The API checks the member. */
export async function GET(request: Request, { params }: Context) {
  const { shelter, campaign, photo } = await params;
  return forward(request, apiPath("shelters", shelter, "campaigns", campaign, "photos", photo));
}
