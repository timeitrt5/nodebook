import { useEffect, useRef } from 'react';
import type React from 'react';

/**
 * Pure event handler that converts vertical mouse-wheel deltas into horizontal
 * scrolling whenever the container overflows horizontally.
 */
export function applyHorizontalWheel(el: HTMLElement, e: WheelEvent): void {
  if (el.scrollWidth <= el.clientWidth + 1) return;
  if (e.shiftKey) return;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  if (e.deltaY === 0) return;

  const scale = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? el.clientWidth * 0.8 : 1;
  const delta = e.deltaY * scale;

  const atStart = el.scrollLeft <= 0 && delta < 0;
  const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && delta > 0;
  if (atStart || atEnd) return;

  e.preventDefault();
  el.scrollLeft += delta;
}

/**
 * React event handler convenience wrapper for simple onWheel binding.
 */
export function handleHorizontalWheel(e: React.WheelEvent<HTMLElement>): void {
  applyHorizontalWheel(e.currentTarget, e.nativeEvent);
}

/**
 * Reusable ref hook that attaches a non-passive wheel listener so vertical
 * mouse-wheel scrolling smoothly scrolls horizontal toolbars and tab bars
 * without triggering passive event listener warnings in Chromium/WebView2.
 */
export function useHorizontalWheelScroll<T extends HTMLElement>(): React.RefObject<T | null> {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      applyHorizontalWheel(el, e);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, []);

  return ref;
}
