import { editError, photoError, type EditError, type Result } from "./store";

type Body = { json: unknown } | { file: File };

/** The error of a refused answer. Only a 413 of a photo has two causes; a proxy can send it with no JSON. */
async function errorOf(response: Response, photo: boolean): Promise<EditError> {
  if (!photo) return editError(response.status);
  const json = response.status === 413 ? await response.json().catch(() => null) : null;
  return photoError(response.status, json?.detail);
}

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
    if (!response.ok) return { error: await errorOf(response, Boolean(body && "file" in body)) };
    return { ok: (response.status === 204 ? null : await response.json()) as T };
  } catch {
    return { error: "unavailable" };
  }
}
