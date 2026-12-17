"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { parseCampaignIds } from "../lib/sponsorship";
import { SponsorDiscovery } from "./SponsorDiscovery";

/**
 * Screen 8, sponsor discovery: the sponsor filters the opportunities by type of help, selects one campaign or more,
 * and enters one amount. The selection and the amount go in the URL of the review page, and also in the URL of this page,
 * so the Change link, the Back link and the browser Back button keep them.
 */
export function SponsorDiscoveryPage() {
  // useSearchParams needs a Suspense boundary. Until the URL is known, nothing is selected.
  return (
    <Suspense fallback={<SponsorDiscovery />}>
      <DiscoveryFromUrl />
    </Suspense>
  );
}

function DiscoveryFromUrl() {
  const params = useSearchParams();
  return (
    <SponsorDiscovery
      initialIds={parseCampaignIds(params.get("campaigns") ?? undefined)}
      initialAmount={params.get("amount") ?? ""}
    />
  );
}
