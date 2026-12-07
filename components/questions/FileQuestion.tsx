import { useState } from "react";
import type { Messages } from "../../i18n/en";
import { FILE_ACCEPT, inspectFile, isFileMeta } from "../../lib/file";
import { stripEmoji } from "../../lib/text";
import type { AnswerValue, Question } from "../../lib/types";
import { describedBy, QuestionFrame } from "./QuestionFrame";

type Props = {
  question: Question;
  value: AnswerValue | undefined;
  error?: string;
  profileNote?: string;
  languageNote?: string;
  t: Messages;
  onChange: (value: AnswerValue | undefined) => void;
  onFileIssue: (issue: "file_type" | "file_size" | null) => void;
};

export function FileQuestion({ question, value, error, profileNote, languageNote, t, onChange, onFileIssue }: Props) {
  const [picker, setPicker] = useState(0);
  const meta = isFileMeta(value) ? value : undefined;
  return (
    <QuestionFrame
      id={question.id}
      label={stripEmoji(question.question)}
      labelFor={meta ? undefined : question.id}
      required={question.required}
      t={t}
      profileNote={profileNote}
      languageNote={languageNote}
      error={error}
    >
      <div className={error ? "file-zone is-error" : "file-zone"}>
        <input
          key={picker}
          id={question.id}
          className="file-input"
          type="file"
          accept={FILE_ACCEPT}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(question.id, !meta, Boolean(error))}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const result = inspectFile(file.name, file.type, file.size);
            if (!result.ok) {
              onChange(undefined);
              onFileIssue(result.error);
              event.target.value = "";
              return;
            }
            onFileIssue(null);
            onChange(result.meta);
          }}
        />
        {meta ? (
          <div className="file-row">
            <span className="icon" aria-hidden="true">
              description
            </span>
            <span className="file-name">{meta.file_name}</span>
            <button
              type="button"
              className="icon-button"
              aria-label={t.removeFile}
              onClick={() => {
                onChange(undefined);
                onFileIssue(null);
                setPicker((current) => current + 1);
              }}
            >
              <span className="icon" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        ) : (
          <label className="file-empty" htmlFor={question.id}>
            <span className="icon" aria-hidden="true">
              upload_file
            </span>
            <span className="file-empty-copy">
              <span>{t.fileEmpty}</span>
              <span className="file-empty-hint">{t.fileHint}</span>
            </span>
          </label>
        )}
      </div>
    </QuestionFrame>
  );
}
