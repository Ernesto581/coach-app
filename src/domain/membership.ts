export type MembershipStatus = "active" | "due-soon" | "overdue";

const DAY_MS = 24 * 60 * 60 * 1000;
export const DUE_SOON_DAYS = 5;

export function daysUntil(isoDate: string, today: Date = new Date()): number {
  const due = Date.UTC(...parseIso(isoDate));
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((due - now) / DAY_MS);
}

export function membershipStatus(isoDate: string, today: Date = new Date()): MembershipStatus {
  const days = daysUntil(isoDate, today);
  if (days < 0) return "overdue";
  if (days <= DUE_SOON_DAYS) return "due-soon";
  return "active";
}

function parseIso(isoDate: string): [number, number, number] {
  const [y, m, d] = isoDate.split("-").map(Number);
  return [y, m - 1, d];
}

function toIso(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Today's local date as YYYY-MM-DD. */
export function todayIso(today: Date = new Date()): string {
  return toIso(today);
}

/**
 * Next due date after paying one more month: counts from the current due date
 * if it is still in the future, otherwise from today. Month-end days clamp
 * (Jan 31 + 1 month = Feb 28/29).
 */
export function renewMembership(dueDate: string | null, today: Date = new Date()): string {
  const base = dueDate && daysUntil(dueDate, today) > 0 ? new Date(...parseIso(dueDate)) : new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const day = base.getDate();
  const next = new Date(base.getFullYear(), base.getMonth() + 1, 1);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, lastDay));
  return toIso(next);
}
