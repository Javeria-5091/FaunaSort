import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { extractDirectImageUrls, isSafeHttpUrl } from '../utils/format';

function InlineImagePreview({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (failed) {
    return (
      <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-black/10 dark:bg-white/10 px-2.5 py-1.5 text-xs opacity-85">
        <ImageOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Preview unavailable for image link</span>
      </div>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2 block overflow-hidden rounded-lg border border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5 max-w-[240px]"
    >
      <img
        src={url}
        alt="Linked image preview"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full max-h-44 object-cover block"
      />
    </a>
  );
}

function renderInlineTokens(text: string, isUser: boolean): React.ReactNode[] {
  // Tokenize URLs, inline `code`, **bold**, and *italic* safely in React JSX
  const tokenRegex =
    /(https?:\/\/[^\s<>'"]+)|(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\*[^*\n]+\*)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (match[1] && isSafeHttpUrl(token)) {
      const cleaned = token.replace(/[.,;:!?)]+$/, '');
      const trailing = token.slice(cleaned.length);
      nodes.push(
        <a
          key={`url-${keyCounter++}`}
          href={cleaned}
          target="_blank"
          rel="noopener noreferrer"
          className={`underline underline-offset-2 break-all transition-opacity hover:opacity-80 ${
            isUser
              ? 'text-white decoration-white/60'
              : 'text-[#2563EB] dark:text-[#38BDF8] decoration-[#2563EB]/40 dark:decoration-[#38BDF8]/40'
          }`}
        >
          {cleaned}
        </a>
      );
      if (trailing) {
        nodes.push(trailing);
      }
    } else if (match[2]) {
      nodes.push(
        <code
          key={`code-${keyCounter++}`}
          className={`font-mono text-[0.88em] px-1.5 py-0.5 rounded ${
            isUser
              ? 'bg-white/20 text-white'
              : 'bg-[#DBEAFE]/75 dark:bg-[#0F172A] text-[#1D4ED8] dark:text-[#7DD3FC]'
          }`}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (match[3]) {
      nodes.push(
        <strong key={`bold-${keyCounter++}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (match[4]) {
      nodes.push(
        <em key={`em-${keyCounter++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

interface SafeMessageContentProps {
  content: string;
  isUser: boolean;
}

export function SafeMessageContent({
  content,
  isUser,
}: SafeMessageContentProps) {
  const lines = content.split('\n');
  const imageUrls = extractDirectImageUrls(content);

  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyBase: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul
        key={`list-${keyBase}`}
        className="my-1.5 list-disc pl-5 space-y-1 text-[14.5px] leading-relaxed"
      >
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineTokens(item, isUser)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const bulletMatch = rawLine.match(/^\s*[-*•]\s+(.+)/);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      return;
    }

    flushList(index);

    if (rawLine.trim() === '') {
      blocks.push(<div key={`sp-${index}`} className="h-2" aria-hidden="true" />);
    } else {
      blocks.push(
        <p key={`p-${index}`} className="text-[14.5px] leading-relaxed break-words">
          {renderInlineTokens(rawLine, isUser)}
        </p>
      );
    }
  });

  flushList(lines.length);

  return (
    <div>
      {blocks}
      {imageUrls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {imageUrls.slice(0, 3).map((url) => (
            <InlineImagePreview key={url} url={url} />
          ))}
        </div>
      )}
    </div>
  );
}
