import { expect, test, vi } from "vitest";

import { serialSaver } from "../../lib/shelterPage/serialSaver";
import { later } from "./later";

test("an edit that restores the value of before, during a slow save, is sent after that save", async () => {
  const answers: (() => void)[] = [];
  const send = vi.fn((value: string) => {
    const slow = later(value);
    answers.push(slow.answer);
    return slow.promise;
  });
  const saver = serialSaver<string>("A", (a, b) => a === b, send);
  saver.save("B");
  saver.save("A"); // The member types the text of before again while B is on the way.
  expect(send).toHaveBeenCalledTimes(1);
  answers[0]();
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  expect(send.mock.calls.map(([value]) => value)).toEqual(["B", "A"]);
  answers[1]();
  await vi.waitFor(() => expect(saver.busy()).toBe(false));
  saver.save("A"); // A is confirmed now, so it is not sent again.
  await vi.waitFor(() => expect(saver.busy()).toBe(false));
  expect(send).toHaveBeenCalledTimes(2);
});

test("the confirmed value is not sent again, and onSame tells it", async () => {
  const send = vi.fn(async (value: string) => value);
  const onSame = vi.fn();
  const saver = serialSaver<string>("A", (a, b) => a.trim() === b.trim(), send, onSame);
  saver.save("A ");
  await vi.waitFor(() => expect(onSame).toHaveBeenCalledTimes(1));
  expect(send).not.toHaveBeenCalled();
});
