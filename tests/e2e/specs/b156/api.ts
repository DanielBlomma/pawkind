import type { Page, Request } from "@playwright/test";

import { cookieOf, shelterOf } from "../b22t/api";
import { pdfBytes } from "../pdfFile";

const apiURL = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;
export const pdf = { name: "vet.pdf", mimeType: "application/pdf", buffer: pdfBytes("evidence-marker") };

/** The evidence file in the API: its status, its type and its bytes, as a member of the shelter reads them. */
export async function apiFile(page: Page, id: string) {
  const Cookie = await cookieOf(page.context());
  const answer = await fetch(`${apiURL}/shelters/${await shelterOf(Cookie)}/campaigns/${id}/evidence`, { headers: { Cookie } });
  return { status: answer.status, type: answer.headers.get("content-type"), bytes: Buffer.from(await answer.arrayBuffer()) };
}

/** The upload of the evidence file by the page. */
export const isUpload = (request: Request) => request.method() === "PUT" && new URL(request.url()).pathname.endsWith("/evidence");

/** The requests to the evidence routes, and each request with the content of the file. */
export function sentWithFile(page: Page) {
  const sent: string[] = [];
  page.on("request", (request) => {
    const body = request.postDataBuffer()?.toString("latin1") ?? "";
    if (/\/evidence(\/|$)/.test(new URL(request.url()).pathname) || body.includes("evidence-marker")) sent.push(request.url());
  });
  return sent;
}
