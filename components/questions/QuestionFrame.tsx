import type { ReactNode } from "react";
import type { Messages } from "../../i18n/en";

export function describedBy(id: string, hint: boolean, error: boolean): string | undefined {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

type FrameProps = {
  id: string;
  label: string;
  labelFor?: string;
  required: boolean;
  t: Messages;
  profileNote?: string;
  languageNote?: string;
  hint?: string;
  error?: string;
  onLeave?: () => void;
  children: ReactNode;
};

export function QuestionFrame({
  id,
  label,
  labelFor,
  required,
  t,
  profileNote,
  languageNote,
  hint,
  error,
  onLeave,
  children,
}: FrameProps) {
  return (
    <div
      className="field"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onLeave?.();
      }}
    >
      <label id={`${id}-label`} htmlFor={labelFor}>
        {label}
      </label>
      {!required || profileNote ? (
        <p className="meta">
          {required ? null : <span className="optional">{t.optional}</span>}
          {profileNote ? (
            <span className="badge">
              <span className="icon" aria-hidden="true">
                account_circle
              </span>
              {profileNote}
            </span>
          ) : null}
        </p>
      ) : null}
      {languageNote ? <p className="note">{languageNote}</p> : null}
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="error" role="alert">
          <span className="icon icon-error" aria-hidden="true">
            error
          </span>
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
