/** The session cookie in the Set-Cookie headers of the API: the token and the max age in seconds, or null. */
export function sessionOf(setCookies: string[], name: string): { token: string; maxAge?: number } | null {
  for (const header of setCookies) {
    const [pair, ...attributes] = header.split(";");
    const at = pair.indexOf("=");
    if (at < 0 || pair.slice(0, at).trim() !== name) continue;
    const token = pair.slice(at + 1).trim();
    const maxAge = attributes.map((part) => part.trim().split("=")).find(([key]) => key.toLowerCase() === "max-age");
    return token ? { token, maxAge: Number(maxAge?.[1]) || undefined } : null;
  }
  return null;
}
