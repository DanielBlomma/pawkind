import type { Page } from "@playwright/test";

type Node = { nodeId: number; pseudoType?: string; children?: Node[]; pseudoElements?: Node[] };

/** The node with the id in the tree of the DOM domain. */
function find(node: Node, id: number): Node | undefined {
  if (node.nodeId === id) return node;
  for (const child of node.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
}

/** The content box of the ::before of the BM item (the "/"), from Chromium DOM.getBoxModel, in CSS px. */
export async function slashBox(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const { root } = await cdp.send("DOM.getDocument", { depth: -1, pierce: true });
  const selector = "header .shell-language li + li";
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
  const before = find(root as Node, nodeId)?.pseudoElements?.find((pseudo) => pseudo.pseudoType === "before");
  const { model } = await cdp.send("DOM.getBoxModel", { nodeId: before!.nodeId });
  await cdp.detach();
  const xs = [0, 2, 4, 6].map((at) => model.content[at]);
  const ys = [1, 3, 5, 7].map((at) => model.content[at]);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}
