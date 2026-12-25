import { baseURL } from "../../webServers";

const json = "application/json";
const login = '{"detail":"Login required"}';
const wrong = '{"detail":"Wrong origin"}';
const other = "https://attacker.example";

/** Method, path, Origin, then the status, Content-Type and body of the base c7dbdd90, for shelter s and campaign c. */
export type Row = [string, string, string, number, string | undefined, string];

export const rows = (s: string, c: string): Row[] => [
  ["GET", `/api/campaigns/${c}/photos/${s}`, "", 404, json, '{"detail":"Photo not found"}'],
  ["GET", `/api/shelter-pages/${s}/photos/${c}`, "", 404, json, `{"detail":"${s === "help" || s === "settings" ? "Shelter" : "Photo"} not found"}`],
  ["GET", `/api/shelters/${s}/page`, "", 401, json, login],
  ["GET", `/api/shelters/${s}/page/team/x`, "", 405, json, '{"detail":"Method Not Allowed"}'],
  ["DELETE", `/api/shelters/${s}/page/team/x`, baseURL, 401, json, login],
  ["PUT", `/api/shelters/${s}/page/about`, baseURL, 401, json, login],
  ["PUT", `/api/shelters/${s}/page/about`, other, 403, json, wrong],
  ["PUT", `/api/shelters/${s}/place`, baseURL, 401, json, login],
  ["PUT", `/api/shelters/${s}/place`, other, 403, json, wrong],
  ["GET", `/api/shelters/${s}/place`, "", 405, undefined, ""],
  ["POST", `/api/shelters/${s}/campaigns/${c}/photos`, baseURL, 401, json, login],
  ["POST", `/api/shelters/${s}/campaigns/${c}/photos`, other, 403, json, wrong],
  ["GET", `/api/shelters/${s}/campaigns/${c}/photos/${s}`, "", 401, json, login],
];
