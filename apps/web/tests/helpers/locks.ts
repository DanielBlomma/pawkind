/**
 * jsdom has no Web Locks. Each unit test gets one lock queue, as the browser gives the lock to one change at a time
 * (vitest.config.ts). A test can still stub navigator itself.
 */
let queue: Promise<unknown> = Promise.resolve();

function request<T>(_name: string, change: () => Promise<T>): Promise<T> {
  const run = queue.then(change);
  queue = run.catch((error: unknown) => error);
  return run;
}

Object.defineProperty(navigator, "locks", { configurable: true, value: { request } });
