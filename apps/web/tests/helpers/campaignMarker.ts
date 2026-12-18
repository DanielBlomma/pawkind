import { NextRequest } from "next/server";

import { campaignNotFoundHeader } from "../../lib/not-found";
import proxy from "../../proxy";

// The proxy passes its request headers on with the x-middleware-request- prefix (NextResponse.next and rewrite).
export async function campaignMarker(path: string, init?: { headers: Record<string, string> }) {
  const response = await proxy(new NextRequest(new URL(path, "http://localhost"), init));
  return response.headers.get(`x-middleware-request-${campaignNotFoundHeader}`);
}
