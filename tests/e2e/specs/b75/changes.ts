/** Each change of the page of a shelter through the forward route of the web app (B-75), for the isolation test. */
export function changeCalls(shelter: string, person: string): [string, string, object?][] {
  const base = `/api/shelters/${shelter}`;
  // PUT /api/shelters/{id}/place joins this list when PUT /shelters/{shelter_id}/place (B-66) is on main.
  return [
    ["PUT", `${base}/page/about`, { about: "Changed by another shelter." }],
    ["POST", `${base}/page/team`, { name: "Intruder", role: "None", consent: true }],
    ["PUT", `${base}/page/team/${person}`, { name: "Intruder", role: "None", text: "", consent: true }],
    ["DELETE", `${base}/page/team/${person}`],
  ];
}

/** The two photo uploads of a page, with a file that is not a photo. */
export function photoCalls(shelter: string, person: string) {
  const base = `/api/shelters/${shelter}/page`;
  return [`${base}/photo`, `${base}/team/${person}/photo`];
}

export const notAPhoto = { file: { name: "a.png", mimeType: "image/png", buffer: Buffer.from("not a photo") } };
