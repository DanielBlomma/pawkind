import { editError, type Result } from "./store";

type Body = { json: unknown } | { file: File };

/** One call through the forward route (app/api/shelters), with the JSON of the answer or the error. */
export async function call<T>(method: string, path: string, body?: Body): Promise<Result<T>> {
  const init: RequestInit = { method };
  if (body && "json" in body) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body.json);
  } else if (body) {
    init.body = new FormData();
    init.body.append("file", body.file);
  }
  try {
    const response = await fetch(path, init);
    if (!response.ok) return { error: editError(response.status, Boolean(body && "file" in body)) };
    return { ok: (response.status === 204 ? null : await response.json()) as T };
  } catch {
    return { error: "unavailable" };
  }
}
