/** The first about:srcdoc frame with Chapter 02 is Discover (Main.dc.html). */
export async function findDiscover(page) {
  for (let i = 0; i < 60; i++) {
    for (const f of page.frames()) {
      if (f.url().startsWith("about:srcdoc") && (await f.locator("#discover").count().catch(() => 0))) return f;
    }
    await page.waitForTimeout(1000);
  }
  throw new Error("No Discover frame");
}

/** In the frame: each blob photo as base64, named after its section. */
export async function readPhotos() {
  const list = [];
  for (const img of document.querySelectorAll('img[src*="/_blob/"]')) {
    const res = await fetch(img.currentSrc);
    const ext = res.headers.get("content-type").split("/")[1].replace("jpeg", "jpg");
    const bytes = new Uint8Array(await res.arrayBuffer());
    const data = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
    list.push({ src: img.getAttribute("src"), name: `${img.closest("section[id]")?.id ?? "hero"}.${ext}`, data });
  }
  return list;
}
