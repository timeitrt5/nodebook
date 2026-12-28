import React, { useEffect, useState } from 'react';
import { Check, Copy, ImageOff } from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import { TagColorGroup } from '../types/workspace';
import { getTokenColor, highlightCodeLine } from '../utils/syntaxHighlight';
import { getColorForTag } from '../utils/tagColors';

interface MarkdownRendererProps {
  content: string;
  onToggleCheckbox: (lineIndex: number) => void;
  onClickWikiLink: (title: string) => void;
  onClickTag: (tag: string) => void;
  existingNoteTitles: Set<string>;
  tagColorGroups?: TagColorGroup[];
  hideLeadingH1Title?: string;
}

const ImageBlock: React.FC<{ src: string; alt: string; fallbackLabel: string }> = ({
  src,
  alt,
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <figure
        className="my-3 flex items-center gap-2 rounded-lg px-3.5 py-3 text-[12.5px]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <ImageOff className="h-4 w-4 shrink-0 opacity-70" />
        <span>{alt || fallbackLabel}</span>
      </figure>
    );
  }

  return (
    <figure className="my-3">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="max-w-full rounded-lg border object-contain"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
          maxHeight: '460px',
        }}
      />
      {alt && (
        <figcaption
          className="mt-1.5 text-[11.5px]"
          style={{ color: 'var(--text-muted)' }}
        >
          {alt}
        </figcaption>
      )}
    </figure>
  );
};

const CodeBlock: React.FC<{ code: string; language: string }> = ({ code, language }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : true
  );

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const area = document.createElement('textarea');
      area.value = code;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(area);
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const lines = code.split('\n');
  const displayLang = language.trim() || t.codeBlock.plainText;

  return (
    <div
      className="my-3.5 overflow-hidden rounded-lg border"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div
        className="flex items-center justify-between px-3 py-1.5 border-b"
        style={{
          backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.03)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <span
          className="font-mono text-[10.5px] font-medium uppercase tracking-wider select-none"
          style={{ color: 'var(--text-muted)' }}
        >
          {displayLang}
        </span>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer"
          style={{
            color: copied ? 'var(--accent)' : 'var(--text-secondary)',
            backgroundColor: copied ? 'var(--accent-soft)' : 'transparent',
          }}
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" />
              <span>{t.codeBlock.copied}</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>{t.codeBlock.copy}</span>
            </>
          )}
        </button>
      </div>

      <pre className="!my-0 !rounded-none !border-0 !bg-transparent overflow-x-auto px-4 py-3 text-[12.5px] leading-[1.6] font-mono">
        <code className="!bg-transparent !p-0">
          {lines.map((line, li) => (
            <div key={li} className="whitespace-pre min-h-[1.2em]">
              {highlightCodeLine(line, language).map((tok, ti) => (
                <span
                  key={ti}
                  style={{
                    color: getTokenColor(tok.type, isDark),
                    fontStyle: tok.type === 'comment' ? 'italic' : undefined,
                  }}
                >
                  {tok.text}
                </span>
              ))}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
};

/**
 * Render inline Markdown tokens: wiki-links, tags, bold, italic, strike, code, links.
 */
function renderInline(
  text: string,
  keyPrefix: string,
  onClickWikiLink: (title: string) => void,
  onClickTag: (tag: string) => void,
  existingNoteTitles: Set<string>,
  openTooltip: (title: string) => string,
  createTooltip: (title: string) => string,
  tagColorGroups: TagColorGroup[] = []
): React.ReactNode[] {
  const tokenRegex =
    /(\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]|`([^`\n]+)`|\*\*([^*]+)\*\*|~~([^~]+)~~|\*([^*\n]+)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(?:^|(?<=[\s,(]))#([\p{L}][\p{L}\p{N}_-]*(?:\/[\p{L}\p{N}_-]+)*))/gu;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const key = `${keyPrefix}-${idx++}`;

    if (match[2] !== undefined) {
      // Wiki-link [[target|alias]]
      const target = match[2].trim();
      const alias = (match[3] || target).trim();
      const exists = existingNoteTitles.has(target.toLowerCase());
      nodes.push(
        <button
          key={key}
          type="button"
          onClick={() => onClickWikiLink(target)}
          className="inline font-medium underline underline-offset-[3px] transition-opacity hover:opacity-80 cursor-pointer"
          style={{
            color: exists ? 'var(--accent)' : 'var(--text-secondary)',
            textDecorationStyle: exists ? 'solid' : 'dashed',
          }}
          title={exists ? openTooltip(target) : createTooltip(target)}
        >
          {alias}
        </button>
      );
    } else if (match[4] !== undefined) {
      nodes.push(<code key={key}>{match[4]}</code>);
    } else if (match[5] !== undefined) {
      nodes.push(
        <strong key={key} className="font-semibold">
          {renderInline(match[5], key, onClickWikiLink, onClickTag, existingNoteTitles, openTooltip, createTooltip, tagColorGroups)}
        </strong>
      );
    } else if (match[6] !== undefined) {
      nodes.push(
        <del key={key} className="opacity-65 line-through">
          {match[6]}
        </del>
      );
    } else if (match[7] !== undefined) {
      nodes.push(
        <em key={key} className="italic">
          {renderInline(match[7], key, onClickWikiLink, onClickTag, existingNoteTitles, openTooltip, createTooltip, tagColorGroups)}
        </em>
      );
    } else if (match[8] !== undefined && match[9] !== undefined) {
      nodes.push(
        <a key={key} href={match[9]} target="_blank" rel="noopener noreferrer">
          {match[8]}
        </a>
      );
    } else if (match[10] !== undefined) {
      const tag = match[10].toLowerCase();
      const customColor = getColorForTag(tag, tagColorGroups);
      nodes.push(
        <button
          key={key}
          type="button"
          onClick={() => onClickTag(tag)}
          className="inline text-[0.93em] font-medium transition-opacity hover:opacity-75 cursor-pointer"
          style={{ color: customColor || 'var(--accent)' }}
        >
          #{match[10]}
        </button>
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  onToggleCheckbox,
  onClickWikiLink,
  onClickTag,
  existingNoteTitles,
  tagColorGroups = [],
  hideLeadingH1Title,
}) => {
  const { t } = useTranslation();
  const inline = (text: string, prefix: string) =>
    renderInline(
      text,
      prefix,
      onClickWikiLink,
      onClickTag,
      existingNoteTitles,
      t.notes.openNoteTooltip,
      t.notes.createNoteTooltip,
      tagColorGroups
    );
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const startLine = i;
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      elements.push(
        <CodeBlock
          key={`code-${startLine}`}
          language={lang}
          code={codeLines.join('\n')}
        />
      );
      i += 1;
      continue;
    }

    // Standalone image line ![alt](src)
    const imageLineMatch = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(line.trim());
    if (imageLineMatch) {
      elements.push(
        <ImageBlock
          key={`img-${i}`}
          alt={imageLineMatch[1]}
          src={imageLineMatch[2]}
          fallbackLabel={t.images.fallbackLabel}
        />
      );
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim())) {
      elements.push(<hr key={`hr-${i}`} />);
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,6})\s+(.*)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      // Avoid repeating the note header title as an identical first H1 in Read mode
      if (
        level === 1 &&
        elements.length === 0 &&
        hideLeadingH1Title &&
        text.trim().toLowerCase() === hideLeadingH1Title.trim().toLowerCase()
      ) {
        i += 1;
        continue;
      }
      const rendered = inline(text, `h-${i}`);
      if (level === 1) elements.push(<h1 key={`h1-${i}`}>{rendered}</h1>);
      else if (level === 2) elements.push(<h2 key={`h2-${i}`}>{rendered}</h2>);
      else elements.push(<h3 key={`h3-${i}`}>{rendered}</h3>);
      i += 1;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('> ')) {
      const startIdx = i;
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      elements.push(
        <blockquote key={`bq-${startIdx}`}>
          {quoteLines.map((ql, qi) => (
            <p key={qi} className={qi === quoteLines.length - 1 ? '!mb-0' : '!mb-1.5'}>
              {inline(ql, `bq-${startIdx}-${qi}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Checklist block
    if (/^\s*[-*]\s+\[[ xX]\]/.test(line)) {
      const startIdx = i;
      const items: { lineIndex: number; checked: boolean; text: string }[] = [];
      while (i < lines.length && /^\s*[-*]\s+\[[ xX]\]/.test(lines[i])) {
        const match = /^\s*[-*]\s+\[([ xX])\]\s*(.*)$/.exec(lines[i]);
        if (match) {
          items.push({
            lineIndex: i,
            checked: match[1].toLowerCase() === 'x',
            text: match[2],
          });
        }
        i += 1;
      }
      elements.push(
        <div key={`chk-${startIdx}`} className="my-3 space-y-1.5">
          {items.map((item) => (
            <div key={item.lineIndex} className="flex items-start gap-2.5 group">
              <button
                type="button"
                role="checkbox"
                aria-checked={item.checked}
                onClick={() => onToggleCheckbox(item.lineIndex)}
                className="mt-[3px] flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-[4px] transition-all cursor-pointer"
                style={{
                  backgroundColor: item.checked ? 'var(--accent)' : 'transparent',
                  border: item.checked
                    ? '1px solid var(--accent)'
                    : '1.5px solid var(--border-strong)',
                  color: 'var(--accent-text)',
                }}
              >
                {item.checked && <Check className="h-3 w-3 stroke-[2.8] animate-check-pop" />}
              </button>
              <span
                className={`leading-[1.6] transition-opacity ${
                  item.checked ? 'line-through opacity-55' : ''
                }`}
              >
                {inline(item.text, `chk-i-${item.lineIndex}`)}
              </span>
            </div>
          ))}
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const startIdx = i;
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i]) && !/^\s*[-*]\s+\[[ xX]\]/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i += 1;
      }
      elements.push(
        <ul key={`ul-${startIdx}`}>
          {items.map((item, idx) => (
            <li key={idx}>{inline(item, `ul-${startIdx}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const startIdx = i;
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i += 1;
      }
      elements.push(
        <ol key={`ol-${startIdx}`}>
          {items.map((item, idx) => (
            <li key={idx}>{inline(item, `ol-${startIdx}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Empty line
    if (line.trim() === '') {
      i += 1;
      continue;
    }

    // Paragraph (join contiguous plain lines)
    const startIdx = i;
    const pLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.test(lines[i].trim()) &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith('> ') &&
      !lines[i].trim().startsWith('```') &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i].trim())
    ) {
      pLines.push(lines[i]);
      i += 1;
    }
    elements.push(
      <p key={`p-${startIdx}`}>
        {pLines.map((pLine, li) => (
          <React.Fragment key={li}>
            {li > 0 && <br />}
            {inline(pLine, `p-${startIdx}-${li}`)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return (
    <div className="md-prose" style={{ fontSize: 'var(--editor-font-size)' }}>
      {elements.length > 0 ? (
        elements
      ) : (
        <p style={{ color: 'var(--text-muted)' }}>{t.notes.emptyPreviewHint}</p>
      )}
    </div>
  );
};
