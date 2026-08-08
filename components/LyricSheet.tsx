import type { ReactNode } from "react";

/**
 * A deliberately tiny renderer for the subset of Markdown the model emits:
 * `### Section` headers, `**bold**`, and `_italic_`. Everything else is treated
 * as literal text, so there is no HTML injection surface and no parser
 * dependency to keep in sync.
 */

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|_[^_]+_)/g;
  let cursor = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > cursor) {
      nodes.push(text.slice(cursor, match.index));
    }
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(<strong key={`${keyPrefix}-b${i++}`}>{token.slice(2, -2)}</strong>);
    } else {
      nodes.push(<em key={`${keyPrefix}-i${i++}`}>{token.slice(1, -1)}</em>);
    }
    cursor = match.index + token.length;
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }
  return nodes;
}

export function LyricSheet({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let buffer: string[] = [];

  const flush = (key: string) => {
    if (buffer.length === 0) return;
    const body = buffer.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    buffer = [];
    if (body) {
      blocks.push(<p key={key}>{renderInline(body, key)}</p>);
    }
  };

  lines.forEach((line, index) => {
    const heading = /^#{1,6}\s+(.*)$/.exec(line.trim());
    if (heading) {
      flush(`p-${index}`);
      blocks.push(<h3 key={`h-${index}`}>{heading[1]}</h3>);
      return;
    }
    if (line.trim() === "") {
      flush(`p-${index}`);
      return;
    }
    buffer.push(line);
  });
  flush("p-end");

  return <div className="lyrics">{blocks}</div>;
}
