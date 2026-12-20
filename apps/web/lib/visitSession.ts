const key = "pawkind-visit";
let memory = "";

/**
 * The anonymous random id of this browser tab (docs/event-log.md). It has no link to a person, an account or a device.
 * Without the tab storage, the id lives until the page reloads. An empty id gives no event, and never an error.
 */
export function visitSession(): string {
  try {
    const id = sessionStorage.getItem(key);
    if (id) return id;
    const added = crypto.randomUUID();
    sessionStorage.setItem(key, added);
    return added;
  } catch {
    memory ||= newId();
    return memory;
  }
}

function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return "";
  }
}
