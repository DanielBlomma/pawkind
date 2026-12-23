import { expect, test, vi } from "vitest";

import { serialSaver } from "../../lib/shelterPage/serialSaver";

test("an edit that restores the value of before, during a slow save, is sent after that save", async () => {
  const answers: ((ok: boolean) => void)[] = [];
  const send = vi.fn((value: string) => {
    void value;
    return new Promise<boolean>((resolve) => answers.push(resolve));
  });
  const saver = serialSaver<string>("A", (a, b) => a === b, send);
  saver.save("B");
  saver.save("A"); // The member types the text of before again while B is on the way.
  expect(send).toHaveBeenCalledTimes(1);
  answers[0](true);
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  expect(send.mock.calls.map(([value]) => value)).toEqual(["B", "A"]);
  answers[1](true);
  await vi.waitFor(() => expect(saver.busy()).toBe(false));
  expect(saver.confirmed()).toBe("A");
});

test("the confirmed value is not sent again, and onSame tells it", async () => {
  const send = vi.fn(async () => true);
  const onSame = vi.fn();
  const saver = serialSaver<string>("A", (a, b) => a.trim() === b.trim(), send, onSame);
  saver.save("A ");
  await vi.waitFor(() => expect(onSame).toHaveBeenCalledTimes(1));
  expect(send).not.toHaveBeenCalled();
});
