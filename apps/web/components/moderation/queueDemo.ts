import { createContext } from "react";

/**
 * True in the demo queue without login (#3112). A demo decision only changes the queue in the tab: it sends no request,
 * and the links to pages that need the moderator login do not show. The real queue keeps the default false.
 */
export const QueueDemo = createContext(false);
