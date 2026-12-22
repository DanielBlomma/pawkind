/** In the browser: the smaller side of each header link. */
export const headerSizes = () =>
  [...document.querySelectorAll("header a")].map((a) => {
    const { width, height } = a.getBoundingClientRect();
    return [a.textContent, Math.min(width, height)] as const;
  });
