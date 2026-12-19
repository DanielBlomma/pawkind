/**
 * In the browser: the horizontal scroll, and each element that cuts its content (hidden, clip, ellipsis or an inner
 * scroll bar). A visually hidden element (1 px or less) is not visible text, so it does not count.
 */
export function cutContent() {
  const width = document.documentElement.clientWidth;
  const cut = [...document.body.querySelectorAll("*")].filter((element) => {
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    if (box.width <= 1 || box.height <= 1 || element.matches("select, textarea, input")) return false;
    const clips = [style.overflowX, style.overflowY].some((value) => value !== "visible");
    const wide = element.scrollWidth > element.clientWidth + 1;
    const high = element.scrollHeight > element.clientHeight + 1;
    return (clips || style.textOverflow === "ellipsis") && (wide || high);
  });
  return {
    scroll: document.documentElement.scrollWidth - width,
    cut: cut.map((element) => element.outerHTML.slice(0, 100)),
  };
}
