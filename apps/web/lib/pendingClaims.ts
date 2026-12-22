const key = "pawkind-pending-claims";

function read(): string[] {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

/** The receipt is not in the new account yet (B-119): the tab keeps the mark, so Try again stays after a reload. */
export function isPending(reference: string): boolean {
  return read().includes(reference);
}

/** Sets or clears the mark of a receipt. Without the tab storage, nothing changes. */
export function setPending(reference: string, pending: boolean): void {
  const rest = read().filter((item) => item !== reference);
  try {
    sessionStorage.setItem(key, JSON.stringify(pending ? [...rest, reference] : rest));
  } catch {
    // The receipt itself is in the same storage, so this is rare: Try again then shows until a reload.
  }
}
