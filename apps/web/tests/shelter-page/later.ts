/** A promise that gives this value when the test calls answer: a slow answer of the API. */
export function later<T>(value: T) {
  let answer = () => {};
  const promise = new Promise<T>((resolve) => {
    answer = () => resolve(value);
  });
  return { promise, answer };
}
