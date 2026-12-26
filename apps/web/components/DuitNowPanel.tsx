import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { formatMoney } from "../lib/money";
import { demoQrText } from "../lib/paymentMethod";
import { DemoQrCode } from "./DemoQrCode";

type Props = { campaignId: string; campaign: string; lang?: string; amount: number };

/** The simulated DuitNow QR payment: the demo QR code with the amount, the campaign name and the Simulated label. */
export function DuitNowPanel({ campaignId, campaign, lang, amount }: Props) {
  const t = useTranslations("Donate");
  const money = formatMoney(amount, useLocale() as Locale);
  return (
    <div className="donate-qr">
      <p className="demo-label">{t("qrLabel")}</p>
      <DemoQrCode text={demoQrText(campaignId)} label={t("qrAlt", { amount: money, campaign })} />
      <p className="donate-qr-amount">{money}</p>
      <p lang={lang}>{campaign}</p>
    </div>
  );
}
