import type { Messages } from "../i18n/en";
import type { Job, Payload } from "../lib/types";

type Props = {
  job: Job;
  t: Messages;
  payload: Payload | null;
  kind: "sent" | "left";
  onBack: () => void;
};

export function Result({ job, t, payload, kind, onBack }: Props) {
  const sent = kind === "sent";
  return (
    <div className="card result">
      <h1>{sent ? t.sentTitle : t.leftTitle}</h1>
      <p className="company">{job.company}</p>
      <p className={sent ? "confirm" : "lead"}>{sent ? t.sentBody(job.company) : t.leftBody}</p>
      {payload ? <pre className="payload">{JSON.stringify(payload, null, 2)}</pre> : null}
      <button type="button" className="btn btn-ghost" onClick={onBack}>
        {t.backToAnswers}
      </button>
    </div>
  );
}
