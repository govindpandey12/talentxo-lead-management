import { Fragment } from "react";

interface HighlightTextProps {
  text: string;
  query: string;
  className?: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Highlights only matching case-insensitive substrings inside text results.
 * Renders plain text unchanged when query is empty.
 */
export function HighlightText({ text, query, className }: HighlightTextProps) {
  const trimmed = query.trim();
  if (!trimmed) {
    return <span className={className}>{text}</span>;
  }

  const pattern = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
  const parts = text.split(pattern);
  const lowerTarget = trimmed.toLowerCase();

  return (
    <span className={className}>
      {parts.map((part, index) =>
        part.toLowerCase() === lowerTarget ? (
          <mark
            key={`${index}-${part}`}
            className="rounded-xs bg-amber-200/80 px-0.5 font-semibold text-foreground"
          >
            {part}
          </mark>
        ) : (
          <Fragment key={`${index}-${part}`}>{part}</Fragment>
        ),
      )}
    </span>
  );
}
