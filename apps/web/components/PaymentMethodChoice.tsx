import { Radio } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { paymentMethods, type PaymentMethod } from "../lib/paymentMethod";

const labels = { duitnow_qr: "methodQr", card: "methodCard" } as const;

/**
 * The one choice of the payment step: DuitNow QR or the simulated card. After the first push of the button the choice
 * is disabled, because the API keeps the method with the key of that attempt.
 */
export function PaymentMethodChoice(props: { value: PaymentMethod; disabled: boolean; onChange: (method: PaymentMethod) => void }) {
  const t = useTranslations("Donate");
  return (
    <fieldset className="pk-fieldset">
      <legend className="pk-legend">{t("methodLegend")}</legend>
      {paymentMethods.map((method) => (
        <Radio
          key={method}
          name="method"
          value={method}
          checked={props.value === method}
          disabled={props.disabled}
          onChange={() => props.onChange(method)}
          label={t(labels[method])}
        />
      ))}
    </fieldset>
  );
}
