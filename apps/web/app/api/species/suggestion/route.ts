import { forward } from "../../../../lib/apiForward";

/** Cat or dog for one photo of the new campaign form (POST /species/suggestion of the API, B-144). No login. */
export async function POST(request: Request) {
  return forward(request, "/species/suggestion");
}
