/**
 * In the browser: the "/" between EN and BM of the header (the ::before of the BM item) as a header part. Its box is
 * the space between the EN text and the BM text. It shows when the content is "/", with a visible colour and size.
 */
export function slashPart() {
  const items = [...document.querySelectorAll("header .shell-language li")];
  const [en, bm] = items.map((item) => {
    const range = document.createRange();
    range.selectNodeContents(item.querySelector("a")!.firstChild!);
    return range.getBoundingClientRect();
  });
  const style = getComputedStyle(items[1], "::before");
  const alpha = Number(style.color.match(/[\d.]+/g)![3] ?? 1);
  const size = parseFloat(style.fontSize);
  const box = { left: en.right, right: bm.left, top: Math.min(en.top, bm.top), bottom: Math.max(en.bottom, bm.bottom) };
  const visible = style.display !== "none" && style.visibility === "visible" && Number(style.opacity) > 0;
  const shown = style.content === '"/"' && visible && alpha > 0 && size >= 8 && box.right - box.left >= size * 0.3;
  return { name: "/", box, shown, cuts: [] as string[] };
}
