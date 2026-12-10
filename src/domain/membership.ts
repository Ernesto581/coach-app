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
