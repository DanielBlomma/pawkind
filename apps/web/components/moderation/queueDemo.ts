import { createContext } from "react";

import type { DemoDecide } from "../../lib/moderationItem";

/**
 * The decision of the demo queue without login (#3112): it sends no request, and the links to pages that need the
 * moderator login do not show. The real queue keeps the default null.
 */
export const QueueDemo = createContext<DemoDecide | null>(null);
