import { forward } from "../../../../../../lib/apiForward";
import { apiPath } from "../../../../../../lib/forwardChecks";

type Context = { params: Promise<{ shelter: string; photo: string }> };

/** A public photo of a shelter page: the shelter photo, or the photo of a person with consent (B-75). */
export async function GET(request: Request, { params }: Context) {
  const { shelter, photo } = await params;
  return forward(request, apiPath("shelter-pages", shelter, "photos", photo));
}
