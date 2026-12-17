import { FieldError } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

interface Props {
  id: string;
  label: string;
  hint: string;
  accept: string;
  error?: string;
  /** The name of the kept file. The browser cannot put it back into a new input, so a text gives it after Back. */
  selected?: string;
  onFile: (file: File) => void;
  disabled?: boolean;
}

/** A native file input with its label, hint, error and the name of the kept file. No drag and drop. */
export function FileField({ id, label, hint, accept, error, selected, onFile, disabled }: Props) {
  const t = useTranslations("NewCampaign");
  const ids = { hint: `nc-${id}-hint`, error: `nc-${id}-error`, selected: `nc-${id}-selected` };
  const describedBy = [ids.hint, error ? ids.error : "", selected ? ids.selected : ""].filter(Boolean).join(" ");
  return (
    <div className="pk-field">
      <label className="pk-label" htmlFor={`nc-${id}`}>
        {label}
      </label>
      <span id={ids.hint} className="pk-hint">
        {hint}
      </span>
      {error ? <FieldError id={ids.error}>{error}</FieldError> : null}
      <input
        id={`nc-${id}`}
        type="file"
        accept={accept}
        disabled={disabled}
        className="pk-input new-campaign-file"
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        // No file means that the shelter closed the file dialog. The file that it selected before stays.
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
        }}
      />
      {selected ? (
        <span id={ids.selected} className="new-campaign-selected">
          {t("selectedFile", { name: selected })}
        </span>
      ) : null}
    </div>
  );
}
