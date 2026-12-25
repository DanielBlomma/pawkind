import type { Locale } from "../../i18n/routing";
import type { DecisionResult } from "../decisionErrors";
import { causeValues } from "../demoTypes";
import type { DemoDecide } from "../moderationItem";
import { decideDemo, type DemoDecision } from "./demoActions";

/**
 * The decision on an item that the demo shelter sent: it changes only the demo store (#3112). A rejection keeps the
 * reason and its language, page. "demoStorage": the store did not keep it, or the item does not wait for review now.
 */
export const decideSent =
  (page: Locale): DemoDecide =>
  (kind, id, action, reason = "", cause): Promise<DecisionResult> => {
    const decision: DemoDecision =
      action === "approve"
        ? { status: "published", cause: causeValues.find((value) => value === cause) }
        : { status: "rejected", reason, reasonLocale: page };
    return decideDemo(kind === "update" ? "updates" : "campaigns", id, decision).then(
      () => "ok",
      () => "demoStorage",
    );
  };
