import { useId } from "react";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  Ref,
  SelectHTMLAttributes,
} from "react";

const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
}

export function Button({ variant = "primary", type = "button", className, ...props }: ButtonProps) {
  return <button type={type} className={classes("pk-button", `pk-button--${variant}`, className)} {...props} />;
}

export function Link({ className, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a className={classes("pk-link", className)} {...props} />;
}

interface FieldTextProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
}

/** The label, the hint and the error of a field, with the ids that connect them to the control. */
function useFieldText({ hint, error }: Omit<FieldTextProps, "label">, describedBy?: string) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return {
    id,
    describedBy: classes(describedBy, hintId, errorId) || undefined,
    hintNode: hint ? (
      <span id={hintId} className="pk-hint">
        {hint}
      </span>
    ) : null,
    errorNode: error ? <FieldError id={errorId}>{error}</FieldError> : null,
  };
}

/**
 * The error text of a field, with an icon, so the error does not show by colour alone.
 * Connect it to the control with aria-describedby. TextField and Select use it; use it also for a fieldset or a file input.
 */
export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <span id={id} className="pk-error">
      <StatusIcon tone="danger" />
      <span>{children}</span>
    </span>
  );
}

export type TextFieldProps = FieldTextProps & Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  type?: "text" | "email" | "tel" | "url" | "search" | "password" | "number";
  /** React 19 passes ref as a prop, so it goes to the input with the other props. */
  ref?: Ref<HTMLInputElement>;
};

export function TextField({ label, hint, error, id: givenId, className, type = "text", ...props }: TextFieldProps) {
  const text = useFieldText({ hint, error }, props["aria-describedby"]);
  const id = givenId ?? text.id;
  return (
    <div className="pk-field">
      <label className="pk-label" htmlFor={id}>
        {label}
      </label>
      {text.hintNode}
      {text.errorNode}
      <input
        {...props}
        id={id}
        type={type}
        className={classes("pk-input", className)}
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={text.describedBy}
      />
    </div>
  );
}

export type SelectProps = FieldTextProps & SelectHTMLAttributes<HTMLSelectElement>;

export function Select({ label, hint, error, id: givenId, className, children, ...props }: SelectProps) {
  const text = useFieldText({ hint, error }, props["aria-describedby"]);
  const id = givenId ?? text.id;
  return (
    <div className="pk-field">
      <label className="pk-label" htmlFor={id}>
        {label}
      </label>
      {text.hintNode}
      {text.errorNode}
      <select
        {...props}
        id={id}
        className={classes("pk-select", className)}
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={text.describedBy}
      >
        {children}
      </select>
    </div>
  );
}

export type ChoiceProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: ReactNode };

export function Checkbox({ label, className, ...props }: ChoiceProps) {
  return (
    <label className={classes("pk-choice", className)}>
      <input type="checkbox" {...props} />
      <span>{label}</span>
    </label>
  );
}

/** Put the radios of one question in a native fieldset with a legend (class pk-fieldset and pk-legend). */
export function Radio({ label, className, ...props }: ChoiceProps) {
  return (
    <label className={classes("pk-choice", className)}>
      <input type="radio" {...props} />
      <span>{label}</span>
    </label>
  );
}

export type StatusTone = "info" | "success" | "warning" | "danger";

const statusIcons: Record<StatusTone, ReactNode> = {
  info: (
    <>
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 10v8M12 6v2" stroke="currentColor" strokeWidth="2.5" />
    </>
  ),
  success: (
    <>
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M7 12.5l3.5 3.5L17 9" fill="none" stroke="currentColor" strokeWidth="2.5" />
    </>
  ),
  warning: (
    <>
      <path d="M12 2.5L22 20.5H2Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 9v6M12 16.5v2" stroke="currentColor" strokeWidth="2.5" />
    </>
  ),
  danger: (
    <>
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 8l8 8M16 8l-8 8" stroke="currentColor" strokeWidth="2.5" />
    </>
  ),
};

function StatusIcon({ tone }: { tone: StatusTone }) {
  return (
    <svg className="pk-status__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-icon={tone}>
      {statusIcons[tone]}
    </svg>
  );
}

export interface StatusMessageProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  tone: StatusTone;
  /** A short visible text that says what the status is, for example "Payment simulated". */
  title: ReactNode;
  children?: ReactNode;
}

/** A status message shows an icon and a title text, so the status never shows by colour alone. */
export function StatusMessage({ tone, title, children, className, ...props }: StatusMessageProps) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={classes("pk-status", `pk-status--${tone}`, className)}
      {...props}
    >
      <StatusIcon tone={tone} />
      <div>
        <p className="pk-status__title">{title}</p>
        {children}
      </div>
    </div>
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={classes("pk-card", className)} {...props} />;
}
