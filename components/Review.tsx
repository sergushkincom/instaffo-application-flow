import { Icon } from "./Icon";
import { Collapse, useSnapshot } from "./motion";
import { formatAnswer } from "../lib/display";
import { stripEmoji } from "../lib/text";
import { reviewListIds } from "../lib/ui-rules";
import type { Answers, Job, Locale, Payload, Question } from "../lib/types";
import type { Messages } from "../i18n/en";

type Props = {
  job: Job;
  answers: Answers;
  locale: Locale;
  t: Messages;
  failed: string[];
  payload: Payload | null;
  onEdit: (id: string) => void;
};

export function Review({ job, answers, locale, t, failed, payload, onEdit }: Props) {
  const failedIds = new Set(failed);
  const deciding = job.questions.filter((question) => failedIds.has(question.id));
  const salaryOnly = deciding.length > 0 && deciding.every(isSalaryQuestion);
  const noticeTitle = salaryOnly ? t.screeningSalaryTitle : t.screeningOtherTitle;
  const rest = reviewListIds(job.questions, failed);
  return (
    <div className="review">
      <h2 id="step-heading" tabIndex={-1}>
        {t.reviewTitle}
      </h2>
      <p className="lead">{t.reviewIntro}</p>
      <Collapse open={failed.length > 0} space={16}>
        {failed.length > 0 ? (
          <div className="screening" id="screening-notice" tabIndex={-1} role="status">
            <div className="notice-title">
              <Icon name="info" />
              <h3>{noticeTitle}</h3>
            </div>
            <p>{t.screeningBody}</p>
            <ul>
              {deciding.map((question) => (
                <li key={question.id}>
                  <AnswerLine question={question} answers={answers} locale={locale} t={t} onEdit={onEdit} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Collapse>
      <ul className="answer-list">
        {rest.map((id) => {
          const question = job.questions.find((item) => item.id === id);
          if (!question) return null;
          return (
            <li key={question.id}>
              <AnswerLine question={question} answers={answers} locale={locale} t={t} onEdit={onEdit} />
            </li>
          );
        })}
      </ul>
      {payload ? <pre className="payload">{JSON.stringify(payload, null, 2)}</pre> : null}
    </div>
  );
}

function isSalaryQuestion(question: Question): boolean {
  return question.id === "salary_expectation" || question.profileField === "salary_expectation";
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
  const snapshot = useSnapshot();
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
      {snapshot ? (
        <span className="btn btn-ghost">{t.change}</span>
      ) : (
        <button type="button" className="btn btn-ghost" aria-label={`${t.change}: ${text}`} onClick={() => onEdit(question.id)}>
          {t.change}
        </button>
      )}
    </div>
  );
}
