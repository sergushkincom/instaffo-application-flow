import { formatAnswer } from "../lib/display";
import { stripEmoji } from "../lib/text";
import type { Answers, Job, Locale, Payload, Question } from "../lib/types";
import type { Messages } from "../i18n/en";

type Props = {
  job: Job;
  answers: Answers;
  locale: Locale;
  t: Messages;
  payload: Payload;
  onEdit: (id: string) => void;
};

export function Review({ job, answers, locale, t, payload, onEdit }: Props) {
  const failed = new Set(payload.screening.failed);
  const deciding = job.questions.filter((question) => failed.has(question.id));
  return (
    <div className="review">
      <h2>{t.reviewTitle}</h2>
      <p className="lead">{t.reviewIntro}</p>
      {payload.screening.passed ? null : (
        <div className="screening" role="status">
          <h3>{t.screeningTitle}</h3>
          <p>{t.screeningBody}</p>
          <p className="decides">{t.decides}</p>
          <ul>
            {deciding.map((question) => (
              <li key={question.id}>
                <AnswerLine question={question} answers={answers} locale={locale} t={t} onEdit={onEdit} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <ul className="answer-list">
        {job.questions.map((question) => (
          <li key={question.id}>
            <AnswerLine question={question} answers={answers} locale={locale} t={t} onEdit={onEdit} />
          </li>
        ))}
      </ul>
      <p className="payload-caption">
        {payload.screening.passed ? t.payloadPreviewPass : t.payloadPreviewFail}
      </p>
      <pre className="payload">{JSON.stringify(payload, null, 2)}</pre>
    </div>
  );
}

function AnswerLine({
  question,
  answers,
  locale,
  t,
  onEdit,
}: {
  question: Question;
  answers: Answers;
  locale: Locale;
  t: Messages;
  onEdit: (id: string) => void;
}) {
  const text = stripEmoji(question.question);
  const shown = formatAnswer(question, answers[question.id], locale, {
    yes: t.yes,
    no: t.no,
    empty: t.notAnswered,
  });
  return (
    <div className="answer-line">
      <div>
        <p className="answer-q">{text}</p>
        <p className="answer-a">{shown}</p>
      </div>
      <button type="button" className="btn btn-ghost" aria-label={`${t.change}: ${text}`} onClick={() => onEdit(question.id)}>
        {t.change}
      </button>
    </div>
  );
}
