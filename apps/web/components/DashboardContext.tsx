"use client";

import { createContext, useContext, type ReactNode } from "react";

import { demoDashboard, type Dashboard } from "../lib/dashboardScope";

const DashboardContext = createContext<Dashboard>(demoDashboard);

/** The server page gives the dashboard of the flow (lib/dashboardOf.ts) to the client parts. */
export function DashboardProvider({ value, children }: { value: Dashboard; children: ReactNode }) {
  return <DashboardContext value={value}>{children}</DashboardContext>;
}

/** The dashboard where the flow started. Without a provider it is the demo dashboard. */
export function useDashboard(): Dashboard {
  return useContext(DashboardContext);
}
