import { useLocale } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { decideSent } from "../../lib/demo/decideSent";
import type { Review } from "../../lib/demo/demoTypes";
import { sentCampaign } from "../../lib/demo/sentCampaign";
import { useDemoStore } from "../../lib/demo/useDemoStore";
import { CampaignItem } from "../moderation/CampaignItem";
import type { Done } from "../moderation/DecisionResult";
import { QueueDemo } from "../moderation/queueDemo";
import { QueueGroup } from "../moderation/QueueGroup";
import { SentUpdate } from "./SentUpdate";

/** The items that wait for review, the oldest first, as in the real queue. The store has the newest first. */
const waiting = <T extends Review>(items: T[] = []) => items.filter((item) => item.status === "waiting").reverse();

/** The campaigns and the updates that the demo shelter sent (#3517). A decision changes the demo store only. */
export function SentItems({ onDone }: { onDone: (done: Done) => void }) {
  const page = useLocale() as Locale;
  const demo = useDemoStore();
  const [campaigns, updates] = [waiting(demo?.campaigns), waiting(demo?.updates)];
  return (
    <QueueDemo value={decideSent(page)}>
      <QueueGroup group="sent" count={campaigns.length + updates.length}>
        {campaigns.map((item) => (
          <CampaignItem key={item.id} campaign={sentCampaign(item, page)} reported={false} onDone={onDone} />
        ))}
        {updates.map((item) => (
          <SentUpdate key={item.id} update={item} onDone={onDone} />
        ))}
      </QueueGroup>
    </QueueDemo>
  );
}
