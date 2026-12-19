/**
 * In the browser: each file field that is narrower than its native parts, the button and the text "No file chosen"
 * (Chromium in en-US). The browser then cuts the text with an ellipsis. cutContent() cannot see this text, because
 * it is inside the native control.
 */
export function cutFileFields() {
  const fields = [...document.querySelectorAll<HTMLInputElement>("input[type=file]")];
  const context = document.createElement("canvas").getContext("2d")!;
  return fields
    .filter((input) => {
      const style = getComputedStyle(input);
      const button = getComputedStyle(input, "::file-selector-button");
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const text = context.measureText("No file chosen").width;
      const needed = parseFloat(button.width) + parseFloat(button.marginInlineEnd) + text;
      const room = input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      return input.clientWidth > 1 && needed > room + 0.5;
    })
    .map((input) => input.outerHTML.slice(0, 80));
}
