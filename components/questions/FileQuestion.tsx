import { useState } from "react";
import type { Messages } from "../../i18n/en";
import { formatFileSize } from "../../lib/format";
import { FILE_ACCEPT, inspectFile, isFileMeta } from "../../lib/file";
import { stripEmoji } from "../../lib/text";
import type { AnswerValue, Locale, Question } from "../../lib/types";
import { describedBy, QuestionFrame } from "./QuestionFrame";

type Props = {
  question: Question;
  value: AnswerValue | undefined;
  locale: Locale;
  error?: string;
  hint?: string;
  profileNote?: string;
  languageNote?: string;
  t: Messages;
  onChange: (value: AnswerValue | undefined) => void;
  onFileIssue: (issue: "file_type" | "file_size" | null) => void;
  onLater: () => void;
};

export function FileQuestion({
  question,
  value,
  locale,
  error,
  hint,
  profileNote,
  languageNote,
  t,
  onChange,
  onFileIssue,
  onLater,
}: Props) {
  const [picker, setPicker] = useState(0);
  const meta = isFileMeta(value) ? value : undefined;
  return (
    <QuestionFrame
      id={question.id}
      label={stripEmoji(question.question)}
      labelFor={question.id}
      required={question.required}
      t={t}
      profileNote={profileNote}
      languageNote={languageNote}
      hint={hint}
      error={error}
    >
      <div className={error ? "file-box is-error" : "file-box"}>
        <input
          key={picker}
          id={question.id}
          className="file-input"
          type="file"
          accept={FILE_ACCEPT}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(question.id, Boolean(hint), Boolean(error))}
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
          <div className="file-chosen">
            <p className="file-name">{meta.file_name}</p>
            <p className="file-size">{formatFileSize(meta.size_bytes, locale)}</p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                onChange(undefined);
                onFileIssue(null);
                setPicker((current) => current + 1);
              }}
            >
              {t.removeFile}
            </button>
          </div>
        ) : (
          <label className="file-empty" htmlFor={question.id}>
            {t.fileEmpty}
          </label>
        )}
      </div>
      <button type="button" className="btn btn-quiet file-later" onClick={onLater}>
        {t.addLater}
      </button>
    </QuestionFrame>
  );
}
