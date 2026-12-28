import React, { useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { useTranslation } from '../lib/i18n';

interface MiniCalendarProps {
  activityDates: Set<string>;
  onSelectDate: (dateStr: string) => void;
}

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const CALENDAR_OPEN_KEY = 'nodebook_mini_calendar_open';

function readInitialCalendarOpen(): boolean {
  try {
    return localStorage.getItem(CALENDAR_OPEN_KEY) === 'true';
  } catch {
    return false;
  }
}

export const MiniCalendar: React.FC<MiniCalendarProps> = ({
  activityDates,
  onSelectDate,
}) => {
  const { t, locale } = useTranslation();
  const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(readInitialCalendarOpen);
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const toggleCalendar = () => {
    setIsCalendarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(CALENDAR_OPEN_KEY, String(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  };

  const todayKey = useMemo(() => toDateKey(new Date()), []);

  const monthLabel = useMemo(() => {
    const raw = viewDate.toLocaleDateString(locale === 'ru' ? 'ru-RU' : 'en-US', {
      month: 'long',
      year: 'numeric',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [viewDate, locale]);

  const calendarCells = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Monday-first offset (Mon = 0 ... Sun = 6)
    const startOffset = (firstOfMonth.getDay() + 6) % 7;

    const cells: { key: string; day: number | null; dateStr: string | null }[] = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push({ key: `pad-${i}`, day: null, dateStr: null });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const m = String(month + 1).padStart(2, '0');
      const d = String(day).padStart(2, '0');
      const dateStr = `${year}-${m}-${d}`;
      cells.push({ key: dateStr, day, dateStr });
    }
    return cells;
  }, [viewDate]);

  const goPrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  return (
    <div
      className="px-3 py-2"
      style={{ borderTop: '1px solid var(--border-subtle)' }}
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={toggleCalendar}
          aria-expanded={isCalendarOpen}
          className="flex items-center gap-1.5 text-[11.5px] font-medium transition-opacity hover:opacity-100 opacity-85 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
          <span>{t.daily.calendarTitle}</span>
          {isCalendarOpen ? (
            <ChevronDown className="h-3 w-3 opacity-60" />
          ) : (
            <ChevronUp className="h-3 w-3 opacity-60" />
          )}
        </button>

        {isCalendarOpen && (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={goPrevMonth}
              className="flex h-5 w-5 items-center justify-center rounded hover:opacity-100 opacity-65 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
              title={t.daily.prevMonth}
              aria-label={t.daily.prevMonth}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              className="flex h-5 w-5 items-center justify-center rounded hover:opacity-100 opacity-65 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
              title={t.daily.nextMonth}
              aria-label={t.daily.nextMonth}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          isCalendarOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="mt-2 space-y-1.5">
            <div className="flex items-center justify-between px-0.5">
              <span
                className="text-[11.5px] font-semibold truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
                  onSelectDate(todayKey);
                }}
                tabIndex={isCalendarOpen ? 0 : -1}
                className="text-[10.5px] font-medium transition-opacity hover:opacity-100 opacity-80 cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                {t.daily.todayLabel}
              </button>
            </div>

            <div className="grid grid-cols-7 gap-0.5 text-center">
              {t.daily.weekdays.map((wd) => (
                <span
                  key={wd}
                  className="text-[10px] font-medium py-0.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {wd}
                </span>
              ))}
              {calendarCells.map((cell) => {
                if (!cell.day || !cell.dateStr) {
                  return <span key={cell.key} className="h-[24px]" />;
                }
                const isToday = cell.dateStr === todayKey;
                const hasActivity = activityDates.has(cell.dateStr);
                return (
                  <button
                    key={cell.key}
                    type="button"
                    tabIndex={isCalendarOpen ? 0 : -1}
                    onClick={() => onSelectDate(cell.dateStr!)}
                    className="relative flex h-[24px] w-full flex-col items-center justify-center rounded text-[11px] tabular-nums transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isToday ? 'var(--accent-soft)' : 'transparent',
                      color: isToday ? 'var(--accent)' : 'var(--text-secondary)',
                      fontWeight: isToday ? 600 : 400,
                      border: isToday ? '1px solid var(--accent)' : '1px solid transparent',
                    }}
                    title={
                      hasActivity
                        ? t.daily.dayHasActivity(cell.dateStr)
                        : t.daily.openDayNote(cell.dateStr)
                    }
                  >
                    <span className="leading-none">{cell.day}</span>
                    {hasActivity && (
                      <span
                        className="mt-[2px] h-[3px] w-[3px] rounded-full"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
