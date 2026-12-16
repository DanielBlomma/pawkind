/**
 * The animals that the donor follows in this browser (Daniel's decision, memory #2214).
 * The localStorage keeps only the animal ids, for example ["milo"]. No personal data.
 */
export const followsKey = "pawkind-follows";

/** The event after a change in this tab. The "storage" event tells only the other tabs. */
export const followsEvent = "pawkind-follows-change";

/** Reads the stored animal ids. Text that is not a list of ids gives no ids. */
export function parseFollows(stored: string | null | undefined): string[] {
  if (!stored) return [];
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** The stored text, or null when the browser does not allow the storage. */
export function readStoredFollows(): string | null {
  try {
    return localStorage.getItem(followsKey);
  } catch {
    return null;
  }
}

export function isFollowing(stored: string | null | undefined, animalId: string): boolean {
  return parseFollows(stored).includes(animalId);
}

/** Starts or stops the follow of one animal. It throws when the browser does not allow the storage. */
export function toggleFollow(animalId: string): void {
  const ids = parseFollows(localStorage.getItem(followsKey));
  const next = ids.includes(animalId) ? ids.filter((id) => id !== animalId) : [...ids, animalId];
  localStorage.setItem(followsKey, JSON.stringify(next));
  window.dispatchEvent(new Event(followsEvent));
}
