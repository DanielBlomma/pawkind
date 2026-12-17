/** Photo reads that the test ends itself, so that the test sets the sequence of two reads. */
export const reads: { resolve: (url: string) => void; reject: (error: Error) => void }[] = [];

export function slowRead(): Promise<string> {
  return new Promise((resolve, reject) => {
    reads.push({ resolve, reject });
  });
}

export const jpeg = (name: string) => new File([name], name, { type: "image/jpeg" });
