/**
 * The saves of one value, one at a time (B-75). A save while another runs only keeps the newest value, and it goes
 * after the running save. A value that is the same as the last confirmed value is not sent (onSame). Thus an old
 * answer never comes after a new one, and an edit that restores the value of before is not lost.
 * send gives the value that the API confirmed (it can differ from the asked value), or null. The promise of save is
 * true when the store has this value at the end of the saves.
 */
export function serialSaver<V>(
  first: V | null,
  same: (a: V, b: V) => boolean,
  send: (value: V, confirmed: V | null) => Promise<V | null>,
  onSame: () => void = () => {},
) {
  let confirmed = first;
  let running = false;
  let next: { value: V } | null = null;
  let ended = Promise.resolve();

  async function run() {
    running = true;
    while (next) {
      const { value } = next;
      next = null;
      if (confirmed !== null && same(value, confirmed)) onSame();
      else confirmed = (await send(value, confirmed)) ?? confirmed;
    }
    running = false;
  }

  return {
    save(value: V): Promise<boolean> {
      next = { value };
      if (!running) ended = run();
      return ended.then(() => confirmed !== null && same(value, confirmed));
    },
    busy: () => running,
  };
}
