/** The browser downloads the file at this object URL, with no new page. */
export function saveFile(url: string, fileName: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
}
