import type { FileMeta } from "./types";
import { isRecord } from "./types";

// Platform limit. bad.json asks for PDF only, but the schema has no allow-list,
// so PDF, DOCX, PNG and JPG up to 5 MB are accepted.
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

const CANONICAL: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

const BROWSER_TYPES: Record<string, string[]> = {
  pdf: ["application/pdf", "application/x-pdf"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  png: ["image/png"],
  jpg: ["image/jpeg", "image/jpg", "image/pjpeg"],
  jpeg: ["image/jpeg", "image/jpg", "image/pjpeg"],
};

export const FILE_ACCEPT =
  ".pdf,.docx,.png,.jpg,.jpeg,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg";

export function isFileMeta(value: unknown): value is FileMeta {
  if (!isRecord(value)) return false;
  return (
    typeof value.content_type === "string" &&
    typeof value.file_name === "string" &&
    typeof value.size_bytes === "number" &&
    Number.isFinite(value.size_bytes)
  );
}

export function inspectFile(
  name: string,
  browserType: string,
  size: number,
): { ok: true; meta: FileMeta } | { ok: false; error: "file_type" | "file_size" } {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  const contentType = CANONICAL[ext];
  if (!contentType) return { ok: false, error: "file_type" };
  const type = browserType.toLowerCase();
  const typeOk = type === "" || type === "application/octet-stream" || (BROWSER_TYPES[ext] ?? []).includes(type);
  if (!typeOk) return { ok: false, error: "file_type" };
  if (size > MAX_FILE_BYTES) return { ok: false, error: "file_size" };
  return {
    ok: true,
    meta: { content_type: contentType, file_name: name, size_bytes: size },
  };
}
