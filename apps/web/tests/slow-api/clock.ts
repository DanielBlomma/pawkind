/** AbortSignal.timeout on the false clock: vitest does not control the clock of the real one. */
export function timeoutSignal(ms: number) {
  const controller = new AbortController();
  setTimeout(() => controller.abort(new DOMException("timeout", "TimeoutError")), ms);
  return controller.signal;
}

/** An API that never answers. Only the signal stops the request. */
export const noAnswer = (_url: string, init: RequestInit) =>
  new Promise<Response>((_, reject) => init.signal?.addEventListener("abort", () => reject(init.signal?.reason)));

/** Puts the result of the read in done.value when the read ends. */
export function watch(read: Promise<unknown>) {
  const done: { value?: unknown } = {};
  void read.then((value) => (done.value = value));
  return done;
}
