import { forward } from "../../../../../lib/apiForward";
import { apiPath } from "../../../../../lib/forwardChecks";

type Context = { params: Promise<{ shelter: string }> };

/** The place of the shelter (PUT /shelters/{shelter_id}/place of the API, B-66). */
export async function PUT(request: Request, { params }: Context) {
  return forward(request, apiPath("shelters", (await params).shelter, "place"));
}
