/**
 * In the browser: the look of the header and the footer bar, the same for the artifact and the app. The artifact
 * Donate link is the pill; in the app, the pill is the span in the 44 px Donate link (#2808).
 */
export function shellLook() {
  const header = document.querySelector("header")!;
  const donate = [...header.querySelectorAll("a")].at(-1)!;
  const pill = donate.querySelector("span") ?? donate;
  const bar = document.querySelector("footer")!.lastElementChild!;
  const size = (element: Element) => {
    const box = element.getBoundingClientRect();
    return `${Math.round(box.width)}x${Math.round(box.height)}`;
  };
  const look = (element: Element) => {
    const style = getComputedStyle(element);
    const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily.split(",")[0].replace(/"/g, "")}`;
    return `${font} ${style.color} on ${style.backgroundColor}`;
  };
  return {
    header: `${size(header)} ${look(header)}`,
    brand: look(header.querySelector("span")!),
    link: look(header.querySelector("nav a")!),
    donate: `${size(pill)} ${look(pill)}`,
    footer: look(bar),
    footerLink: look(bar.querySelector("a")!),
  };
}
