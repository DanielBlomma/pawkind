import type { Page } from "@playwright/test";

type Note = { node: number; role: string; live: string; text: string };

/**
 * The live regions of the copy notes of a card (by the id of its heading), as the Chromium accessibility tree gives
 * them to a screen reader: the browser node id, the role, the effective live setting and the text of their children. It
 * reads the tree, not the DOM attributes.
 */
export async function liveNotes(page: Page, heading: string): Promise<Note[]> {
  const cdp = await page.context().newCDPSession(page);
  const selector = `li.shelter-card:has([id="${heading}"]) .share-kit-note`;
  const count = await page.locator(selector).count();
  const found: Note[] = [];
  for (let index = 0; index < count; index++) {
    const expression = `document.querySelectorAll(${JSON.stringify(selector)})[${index}]`;
    const { result } = await cdp.send("Runtime.evaluate", { expression });
    const { node } = await cdp.send("DOM.describeNode", { objectId: result.objectId });
    const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { backendNodeId: node.backendNodeId, fetchRelatives: true });
    const self = nodes.find((item) => item.backendDOMNodeId === node.backendNodeId)!;
    const live = self.properties?.find((property) => property.name === "live")?.value.value;
    const text = nodes.filter((item) => item.parentId === self.nodeId && item.role?.value === "StaticText");
    const said = text.map((item) => item.name?.value).join("");
    found.push({ node: node.backendNodeId, role: String(self.role?.value), live: String(live), text: said });
  }
  await cdp.detach();
  return found;
}
