import type { Campaign } from "../lib/campaigns";
import { useProgress } from "../lib/useProgress";

/** The progress of a campaign as text, and a bar that repeats the text. The browse card and the campaign page use it. */
export function CampaignProgress({ campaign }: { campaign: Pick<Campaign, "raised" | "target"> }) {
  const { text, full } = useProgress()(campaign);
  return (
    <>
      <p className="campaign-progress-text">{text}</p>
      {/* The bar shows the same value as the text above, so it is hidden from screen readers. */}
      <div className="campaign-bar" aria-hidden="true">
        <div className="campaign-bar-fill" style={{ width: `${full * 100}%` }} />
      </div>
    </>
  );
}
