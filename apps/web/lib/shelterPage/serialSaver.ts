/**
 * The saves of one value, one at a time (B-75). A save while another runs only keeps the newest value, and it goes
 * after the running save. A value that is the same as the last confirmed value is not sent (onSame). Thus an old
 * answer never comes after a new one, and an edit that restores the value of before is not lost.
 * send gives true when the API confirmed the value.
 */
export function serialSaver<V>(
  first: V | null,
  same: (a: V, b: V) => boolean,
  send: (value: V) => Promise<boolean>,
  onSame: () => void = () => {},
) {
  let confirmed = first;
  let running = false;
  let next: { value: V } | null = null;

  async function run() {
    running = true;
    while (next) {
      const { value } = next;
      next = null;
      if (confirmed !== null && same(value, confirmed)) onSame();
      else if (await send(value)) confirmed = value;
    }
    running = false;
  }

  return {
    save(value: V) {
      next = { value };
      if (!running) void run();
    },
    busy: () => running,
    confirmed: () => confirmed,
  };
}
