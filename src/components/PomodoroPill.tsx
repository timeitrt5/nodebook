import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Link2,
  Pause,
  Play,
  RotateCcw,
  Timer,
  X,
} from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import { Task } from '../types/workspace';

interface PomodoroPillProps {
  tasks: Task[];
  onNotify: (msg: string) => void;
}

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

export const PomodoroPill: React.FC<PomodoroPillProps> = ({ tasks, onNotify }) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(FOCUS_SECONDS);
  const [running, setRunning] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [linkedTaskId, setLinkedTaskId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const totalSeconds = mode === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS;
  const progress = Math.min(1, Math.max(0, (totalSeconds - secondsLeft) / totalSeconds));

  const incompleteTasks = useMemo(
    () => tasks.filter((task) => !task.completed),
    [tasks]
  );

  const linkedTask = useMemo(
    () => tasks.find((task) => task.id === linkedTaskId) || null,
    [tasks, linkedTaskId]
  );

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onNotify(
            mode === 'focus' ? t.pomodoro.focusDoneToast : t.pomodoro.breakDoneToast
          );
          return mode === 'focus' ? BREAK_SECONDS : FOCUS_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running, mode, onNotify, t.pomodoro.focusDoneToast, t.pomodoro.breakDoneToast]);

  useEffect(() => {
    if (!running && secondsLeft === 0) {
      setMode((prev) => (prev === 'focus' ? 'break' : 'focus'));
    }
  }, [running, secondsLeft]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const switchMode = (next: 'focus' | 'break') => {
    setRunning(false);
    setMode(next);
    setSecondsLeft(next === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(mode === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div ref={containerRef} className="relative flex items-center">
      <div className="relative flex items-center gap-1.5 h-[26px] px-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] overflow-hidden">
        {/* Subtle progress bar along the bottom edge */}
        <div
          className="pointer-events-none absolute left-0 bottom-0 h-[2px] bg-[var(--accent)] transition-all duration-300"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          title={t.pomodoro.pickTaskTitle}
        >
          <Timer
            size={12}
            className={running ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}
          />
          <span className="font-mono tabular-nums font-medium text-[var(--text-primary)]">
            {mins}:{secs}
          </span>
          <span className="hidden sm:inline text-[10px] text-[var(--text-muted)]">
            {mode === 'focus' ? t.pomodoro.focusLabel : t.pomodoro.breakLabel}
          </span>
          {linkedTask && (
            <span className="hidden md:inline max-w-[110px] truncate text-[10px] text-[var(--accent)]">
              · {linkedTask.title}
            </span>
          )}
        </button>

        <div className="h-3 w-px bg-[var(--border-subtle)] mx-0.5" />

        <button
          type="button"
          onClick={() => setRunning((prev) => !prev)}
          className="p-0.5 rounded text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
          title={running ? t.pomodoro.pause : t.pomodoro.start}
          aria-label={running ? t.pomodoro.pause : t.pomodoro.start}
        >
          {running ? <Pause size={11} /> : <Play size={11} />}
        </button>

        <button
          type="button"
          onClick={resetTimer}
          className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          title={t.pomodoro.reset}
          aria-label={t.pomodoro.reset}
        >
          <RotateCcw size={11} />
        </button>
      </div>

      {menuOpen && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-64 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-xl p-2.5 space-y-2.5 animate-fade-scale">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t.pomodoro.focusLabel} / {t.pomodoro.breakLabel}
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label={t.common.cancel}
            >
              <X size={12} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => switchMode('focus')}
              className={`px-2 py-1.5 rounded-md text-[12px] font-medium border transition-colors ${
                mode === 'focus'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              {t.pomodoro.focusLabel} · {t.pomodoro.presetFocus}
            </button>
            <button
              type="button"
              onClick={() => switchMode('break')}
              className={`px-2 py-1.5 rounded-md text-[12px] font-medium border transition-colors ${
                mode === 'break'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              {t.pomodoro.breakLabel} · {t.pomodoro.presetBreak}
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <Link2 size={11} />
              <span>{t.pomodoro.activeTaskLabel}</span>
            </div>

            <div className="max-h-36 overflow-y-auto space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setLinkedTaskId(null);
                  setMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-[12px] text-left transition-colors ${
                  linkedTaskId === null
                    ? 'bg-[var(--bg-hover)] text-[var(--text-primary)] font-medium'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <span>{t.pomodoro.noTask}</span>
                {linkedTaskId === null && <Check size={12} className="text-[var(--accent)]" />}
              </button>

              {incompleteTasks.map((task) => {
                const selected = linkedTaskId === task.id;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      setLinkedTaskId(task.id);
                      setMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded text-[12px] text-left transition-colors ${
                      selected
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="truncate">{task.title}</span>
                    {selected && <Check size={12} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
