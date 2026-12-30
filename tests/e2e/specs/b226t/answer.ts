import { Agent, request, type ClientRequest, type IncomingMessage } from "node:http";

import { baseURL } from "../../webServers";

/** The answer of the web app. */
export type Answer = { status: number; text: string };

/** A request on a usual connection. With "Connection: close", the server can close it before the client reads the answer. */
export const open = (method: string, path: string, headers?: Record<string, string>) =>
  request(`${baseURL}${path}`, { method, agent: new Agent({ keepAlive: true }), headers: { origin: baseURL, ...headers } });

async function read(response: IncomingMessage): Promise<Answer> {
  let text = "";
  for await (const data of response) text += data;
  return { status: response.statusCode ?? 0, text };
}

/** Waits for the answer, also while the client sends. Then it closes the connection. */
export async function answerOf(sending: ClientRequest) {
  try {
    return await read(await new Promise<IncomingMessage>((done, fail) => sending.on("error", fail).on("response", done)));
  } finally {
    sending.destroy();
  }
}
