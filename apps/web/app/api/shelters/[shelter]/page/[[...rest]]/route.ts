import { forward } from "../../../../../../lib/apiForward";
import { apiPath } from "../../../../../../lib/forwardChecks";

type Context = { params: Promise<{ shelter: string; rest?: string[] }> };

/** The page endpoints of a member (B-75): the page, its photos, the about text, the photo and the team. */
async function handle(request: Request, { params }: Context) {
  const { shelter, rest = [] } = await params;
  return forward(request, apiPath("shelters", shelter, "page", ...rest));
}

export { handle as DELETE, handle as GET, handle as POST, handle as PUT };
