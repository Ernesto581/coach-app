export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled";

export interface Subscription {
  status: SubscriptionStatus;
  /** ISO timestamp. */
  trialEndsAt: string;
  /** ISO timestamp of the end of the paid period, when known. */
  currentPeriodEnd?: string;
  /** Active students included in the tier; `null` = unlimited. */
  studentLimit: number | null;
}

export type SubscriptionState =
  | { kind: "trial"; daysLeft: number }
  | { kind: "trial-ended" }
  | { kind: "active"; daysLeft: number | null }
  | { kind: "expired" }
  | { kind: "canceled" };

const DAY_MS = 86_400_000;

/** Whole days until `iso`, rounding up so "ends later today" counts as 1. */
function daysUntil(iso: string, now: Date): number {
  return Math.ceil((new Date(iso).getTime() - now.getTime()) / DAY_MS);
}

export function subscriptionState(sub: Omit<Subscription, "studentLimit">, now: Date = new Date()): SubscriptionState {
  switch (sub.status) {
    case "canceled":
      return { kind: "canceled" };
    case "past_due":
      return { kind: "expired" };
    case "trialing": {
      const daysLeft = daysUntil(sub.trialEndsAt, now);
      return daysLeft > 0 ? { kind: "trial", daysLeft } : { kind: "trial-ended" };
    }
    case "active": {
      if (!sub.currentPeriodEnd) return { kind: "active", daysLeft: null };
      const daysLeft = daysUntil(sub.currentPeriodEnd, now);
      return daysLeft > 0 ? { kind: "active", daysLeft } : { kind: "expired" };
    }
  }
}
