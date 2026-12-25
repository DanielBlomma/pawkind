import { vi } from "vitest";

type Answer = Blob | "not-found" | null;

/** The mock of makeShareImage (B-143). Each test file calls vi.mock with it. */
export const makeImage = vi.fn<(id: string, size: "square" | "vertical", words: { locale: string }) => Promise<Answer>>();

/** The files that the browser saved: "NAME = object URL". */
export const saved: string[] = [];
/** The object URLs that are not revoked. Each one has the number of its image: "blob:1". */
export const live = new Set<string>();

/** An image that the test finishes later. */
export function held() {
  let finish: (answer: Answer) => void = () => {};
  makeImage.mockReturnValueOnce(new Promise<Answer>((done) => (finish = done)));
  return (answer: Answer) => finish(answer);
}

export const image = () => new Blob(["jpeg"], { type: "image/jpeg" });

/** jsdom has no object URLs and no downloads. Each call of makeImage gives an image. */
export function setUpImages() {
  let count = 0;
  saved.length = 0;
  live.clear();
  makeImage.mockReset().mockImplementation(async () => image());
  URL.createObjectURL = () => {
    const url = `blob:${++count}`;
    live.add(url);
    return url;
  };
  URL.revokeObjectURL = (url) => void live.delete(url);
  HTMLAnchorElement.prototype.click = function () {
    if (!live.has(this.href)) throw new Error(`The object URL is revoked: ${this.href}`);
    saved.push(`${this.download} = ${this.href}`);
  };
}
