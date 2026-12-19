import { useEffect, useState } from 'react';

/** Midnight that starts the next year, in the phone's own time zone. */
export function nextNewYear(now = new Date()): Date {
  return new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
}

export function isNewYearsDay(now = new Date()): boolean {
  return now.getMonth() === 0 && now.getDate() === 1;
}

/** Ticks once a second. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function splitCountdown(now: number) {
  const left = Math.max(0, nextNewYear(new Date(now)).getTime() - now);
  return {
    days: Math.floor(left / 86_400_000),
    hours: Math.floor(left / 3_600_000) % 24,
    minutes: Math.floor(left / 60_000) % 60,
    seconds: Math.floor(left / 1000) % 60,
  };
}

export const pad = (n: number) => String(n).padStart(2, '0');

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
