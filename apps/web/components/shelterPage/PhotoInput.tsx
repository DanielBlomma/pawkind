type Props = { id: string; label: string; describedBy?: string; disabled?: boolean; onFile: (file: File) => void };

/** A native file input in a label that looks like a button (artifact "Change photo"). */
export function PhotoInput({ id, label, describedBy, disabled, onFile }: Props) {
  return (
    <label className="edit-photo" htmlFor={id} data-disabled={disabled}>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="edit-file"
        aria-describedby={describedBy}
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      <span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        {label}
      </span>
    </label>
  );
}
