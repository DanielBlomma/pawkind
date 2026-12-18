/**
 * The path with each segment that does not decode (for example %ZZ) encoded again. next-intl cannot decode such a
 * path and then drops our request headers, so the campaign header and the locale get lost and Next.js gives a 500.
 */
export function decodablePath(pathname: string) {
  return pathname
    .split("/")
    .map((segment) => {
      try {
        decodeURIComponent(segment);
        return segment;
      } catch {
        return encodeURIComponent(segment);
      }
    })
    .join("/");
}
