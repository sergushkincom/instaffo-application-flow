type IconName =
  | "expand_more"
  | "arrow_back"
  | "arrow_forward"
  | "account_circle"
  | "check"
  | "error"
  | "info"
  | "upload_file"
  | "description"
  | "close"
  | "calendar_today"
  | "chevron_left"
  | "chevron_right";

const paths: Record<IconName, string> = {
  expand_more: "M6 9l6 6 6-6",
  chevron_left: "M14 6l-6 6 6 6",
  chevron_right: "M10 6l6 6-6 6",
  arrow_back: "M20 12H4M10 6l-6 6 6 6",
  arrow_forward: "M4 12h16M14 6l6 6-6 6",
  account_circle: "M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6.5 18.5a5.5 5.5 0 0 1 11 0",
  check: "M5 12.5l4.5 4.5L19 7.5",
  error: "M12 8v5M12 16.5h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  info: "M12 11v5M12 8h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  upload_file: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5ZM14 3v5h5M9 15l3-3 3 3M12 12v6",
  description: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5ZM14 3v5h5M8 13h8M8 17h5",
  close: "M7 7l10 10M17 7L7 17",
  calendar_today: "M7 4v2M17 4v2M4 9h16M6 6h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z",
};

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={className ? `icon ${className}` : "icon"}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
