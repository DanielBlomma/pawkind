import { NextRequest } from "next/server";

import { apiDownHeader } from "../../lib/apiDown";
import proxy from "../../proxy";

/** The mark that the proxy gives to the page. The browser always sends the mark: it must never count. */
export async function mark(path: string, init: { method?: string; headers?: Record<string, string> } = {}) {
  const headers = { ...init.headers, [apiDownHeader]: "1" };
  const response = await proxy(new NextRequest(new URL(path, "http://localhost"), { ...init, headers }));
  return response.headers.get(`x-middleware-request-${apiDownHeader}`);
}
