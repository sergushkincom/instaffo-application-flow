"use client";

import { Icon } from "./Icon";

export type SendState = "idle" | "sending" | "done";

export function SendButton({
  state,
  idleLabel,
  sendingLabel,
  doneLabel,
}: {
  state: SendState;
  idleLabel: string;
  sendingLabel: string;
  doneLabel: string;
}) {
  const busy = state !== "idle";
  const name = state === "sending" ? sendingLabel : state === "done" ? doneLabel : idleLabel;
  return (
    <button
      type="submit"
      className="btn btn-primary send-btn"
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      aria-label={name}
    >
      <span className={state === "idle" ? "send-face is-on" : "send-face"} aria-hidden={state !== "idle"}>
        {idleLabel}
      </span>
      <span className={state === "sending" ? "send-face is-on" : "send-face"} aria-hidden={state !== "sending"}>
        <span className="send-spinner" />
      </span>
      <span className={state === "done" ? "send-face is-on" : "send-face"} aria-hidden={state !== "done"}>
        <Icon name="check" className="icon-on-primary" />
      </span>
    </button>
  );
}
