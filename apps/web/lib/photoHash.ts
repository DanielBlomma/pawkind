/** The SHA-256 of the photo file as 64 small hex letters, for the duplicate check of the moderator (B-33). The API keeps only this hash. Undefined when the browser cannot make it: the campaign then has no photo hash. */
export async function photoSha256(file: File): Promise<string | undefined> {
  try {
    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  } catch {
    return undefined;
  }
}
