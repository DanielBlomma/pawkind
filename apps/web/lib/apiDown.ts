import { headers } from "next/headers";

/**
 * The proxy sets this request header (value "1") when the API gave no campaign or shelter for the 404 check: no answer
 * in the limit, no connection or an error (lib/notFoundMarks.ts). Then the page does not wait for a second limit (B-228).
 */
export const apiDownHeader = "x-pawkind-api-down";

/** True when the proxy of this request got no data from the API. */
export async function apiDown(): Promise<boolean> {
  try {
    return (await headers()).has(apiDownHeader);
  } catch {
    return false; // Outside a request (for example in a unit test) there is no mark.
  }
}
