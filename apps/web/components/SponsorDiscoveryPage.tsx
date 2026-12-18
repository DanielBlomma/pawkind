"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import type { PublicView } from "../lib/publicCampaign";
import { parseCampaignIds } from "../lib/sponsorship";
import { SponsorDiscovery } from "./SponsorDiscovery";

/**
 * Screen 8, sponsor discovery: the sponsor filters the opportunities by type of help, selects one campaign or more,
 * and enters one amount. The selection and the amount go in the URL of the review page, and also in the URL of this page,
 * so the Change link, the Back link and the browser Back button keep them.
 */
export function SponsorDiscoveryPage({ initial }: { initial: PublicView[] | null }) {
  // useSearchParams needs a Suspense boundary. Until the URL is known, nothing is selected.
  return (
    <Suspense fallback={<SponsorDiscovery initial={initial} />}>
      <DiscoveryFromUrl initial={initial} />
    </Suspense>
  );
}

function DiscoveryFromUrl({ initial }: { initial: PublicView[] | null }) {
  const params = useSearchParams();
  return (
    <SponsorDiscovery
      initial={initial}
      initialIds={parseCampaignIds(params.get("campaigns") ?? undefined)}
      initialAmount={params.get("amount") ?? ""}
    />
  );
}
