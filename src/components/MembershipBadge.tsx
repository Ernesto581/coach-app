import { daysUntil, membershipStatus } from "@/domain/membership";

const styles = {
  active: "bg-success/15 text-success",
  "due-soon": "bg-warning/15 text-warning",
  overdue: "bg-danger/15 text-danger",
} as const;

export function membershipText(dueDate: string): string {
  const days = daysUntil(dueDate);
  if (days < 0) return `Vencida hace ${-days} ${-days === 1 ? "día" : "días"}`;
  if (days === 0) return "Vence hoy";
  return `Vence en ${days} ${days === 1 ? "día" : "días"}`;
}

export function MembershipBadge({ dueDate }: { dueDate: string }) {
  const status = membershipStatus(dueDate);
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {membershipText(dueDate)}
    </span>
  );
}
