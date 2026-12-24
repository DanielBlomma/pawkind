import type { APIRequestContext } from "@playwright/test";

import { api } from "../../b75/shelter";

const notAPhoto = { file: { name: "a.png", mimeType: "image/png", buffer: Buffer.from("not a photo") } };

/** Each read and each change of the member page of a shelter in the API (B-75 task 1), with its status. */
export async function pageCalls(request: APIRequestContext, shelter: string, person: string, headers: Record<string, string>) {
  const base = `${api}/shelters/${shelter}/page`;
  const about = { about: "Changed by another shelter." };
  const body = { name: "Intruder", role: "None", text: "", consent: true };
  const calls: [string, Promise<{ status(): number }>][] = [
    ["GET page", request.get(base, { headers })],
    ["GET photo", request.get(`${base}/photos/${person}`, { headers })],
    ["PUT about", request.put(`${base}/about`, { headers, data: about })],
    ["PUT photo", request.put(`${base}/photo`, { headers, multipart: notAPhoto })],
    ["POST team", request.post(`${base}/team`, { headers, data: body })],
    ["PUT person", request.put(`${base}/team/${person}`, { headers, data: body })],
    ["PUT person photo", request.put(`${base}/team/${person}/photo`, { headers, multipart: notAPhoto })],
    ["DELETE person", request.delete(`${base}/team/${person}`, { headers })],
  ];
  const answers: Record<string, number> = {};
  for (const [name, call] of calls) answers[name] = (await call).status();
  return answers;
}
