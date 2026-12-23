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
      <span>{label}</span>
    </label>
  );
}
