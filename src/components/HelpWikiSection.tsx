import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Columns2,
  FileText,
  HardDrive,
  Keyboard,
  Network,
  Search,
  Timer,
} from 'lucide-react';
import { useTranslation } from '../lib/i18n';

const SECTION_ICONS: Record<string, React.ReactNode> = {
  notes: <FileText className="h-4 w-4 shrink-0" />,
  'graph-board': <Network className="h-4 w-4 shrink-0" />,
  'tasks-focus': <Timer className="h-4 w-4 shrink-0" />,
  'tabs-split': <Columns2 className="h-4 w-4 shrink-0" />,
  'storage-backups': <HardDrive className="h-4 w-4 shrink-0" />,
  shortcuts: <Keyboard className="h-4 w-4 shrink-0" />,
};

export const HelpWikiSection: React.FC = () => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    notes: true,
    shortcuts: true,
  });

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return t.wiki.sections;

    return t.wiki.sections
      .map((sec) => {
        const titleHit =
          sec.title.toLowerCase().includes(q) || sec.summary.toLowerCase().includes(q);
        const items = titleHit
          ? sec.items
          : sec.items.filter(
              (it) =>
                it.heading.toLowerCase().includes(q) || it.body.toLowerCase().includes(q)
            );
        const shortcuts = titleHit
          ? sec.shortcuts
          : sec.shortcuts?.filter(
              (sc) =>
                sc.keys.toLowerCase().includes(q) || sc.desc.toLowerCase().includes(q)
            );
        if (!titleHit && items.length === 0 && (!shortcuts || shortcuts.length === 0)) {
          return null;
        }
        return { ...sec, items, shortcuts };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [query, t.wiki.sections]);

  const toggleSection = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-5">
      {/* Instant search bar */}
      <div
        className="flex items-center gap-2.5 rounded-lg px-3.5 py-2.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.wiki.searchPlaceholder}
          className="w-full bg-transparent text-[13.5px] outline-none"
          style={{ color: 'var(--text-primary)' }}
        />
      </div>

      {filteredSections.length === 0 ? (
        <div
          className="flex flex-col items-center rounded-lg px-6 py-12 text-center"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <BookOpen className="h-5 w-5 mb-2" style={{ color: 'var(--text-muted)' }} />
          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            {t.wiki.noMatches}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSections.map((sec) => {
            const isOpen = query.trim().length > 0 || expanded[sec.id] === true;
            return (
              <section
                key={sec.id}
                className="rounded-lg overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  onClick={() => toggleSection(sec.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer hover:opacity-95"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--accent)',
                      }}
                    >
                      {SECTION_ICONS[sec.id] || <BookOpen className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0">
                      <h3
                        className="text-[14px] font-semibold truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {sec.title}
                      </h3>
                      <p
                        className="text-[12px] truncate"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {sec.summary}
                      </p>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronDown
                      className="h-4 w-4 shrink-0 opacity-70"
                      style={{ color: 'var(--text-secondary)' }}
                    />
                  ) : (
                    <ChevronRight
                      className="h-4 w-4 shrink-0 opacity-70"
                      style={{ color: 'var(--text-secondary)' }}
                    />
                  )}
                </button>

                {isOpen && (
                  <div
                    className="px-4 pb-4 pt-3 space-y-3"
                    style={{ borderTop: '1px solid var(--border-subtle)' }}
                  >
                    {sec.items.map((item) => (
                      <div key={item.heading} className="space-y-0.5">
                        <h4
                          className="text-[13px] font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {item.heading}
                        </h4>
                        <p
                          className="text-[12.5px] leading-relaxed"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {item.body}
                        </p>
                      </div>
                    ))}

                    {sec.shortcuts && sec.shortcuts.length > 0 && (
                      <div className="space-y-1.5">
                        {sec.shortcuts.map((sc) => (
                          <div
                            key={sc.keys}
                            className="flex items-center justify-between gap-4 rounded-md px-3 py-2"
                            style={{
                              backgroundColor: 'var(--bg-canvas)',
                              border: '1px solid var(--border-subtle)',
                            }}
                          >
                            <span
                              className="text-[12.5px]"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {sc.desc}
                            </span>
                            <kbd
                              className="font-mono text-[11px] font-medium px-2 py-0.5 rounded shrink-0 whitespace-nowrap"
                              style={{
                                backgroundColor: 'var(--bg-elevated)',
                                border: '1px solid var(--border-strong)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              {sc.keys}
                            </kbd>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
