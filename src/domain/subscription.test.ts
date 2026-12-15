import { describe, expect, it } from "vitest";
import { subscriptionState } from "./subscription";

const now = new Date("2026-12-16T12:00:00Z");
const inDays = (d: number) => new Date(now.getTime() + d * 86_400_000).toISOString();

describe("subscriptionState", () => {
  it("is a running trial with days left", () => {
    expect(subscriptionState({ status: "trialing", trialEndsAt: inDays(5) }, now)).toEqual({ kind: "trial", daysLeft: 5 });
  });

  it("counts a partial day as a full day left", () => {
    expect(subscriptionState({ status: "trialing", trialEndsAt: inDays(0.2) }, now)).toEqual({ kind: "trial", daysLeft: 1 });
  });

  it("marks an ended trial", () => {
    expect(subscriptionState({ status: "trialing", trialEndsAt: inDays(-1) }, now)).toEqual({ kind: "trial-ended" });
  });

  it("is active until the paid period ends", () => {
    expect(subscriptionState({ status: "active", trialEndsAt: inDays(-30), currentPeriodEnd: inDays(10) }, now)).toEqual({
      kind: "active",
      daysLeft: 10,
    });
  });

  it("treats an active subscription without an end date as active", () => {
    expect(subscriptionState({ status: "active", trialEndsAt: inDays(-30) }, now)).toEqual({ kind: "active", daysLeft: null });
  });

  it("expires when the paid period ended or payment is late", () => {
    expect(subscriptionState({ status: "active", trialEndsAt: inDays(-60), currentPeriodEnd: inDays(-2) }, now)).toEqual({
      kind: "expired",
    });
    expect(subscriptionState({ status: "past_due", trialEndsAt: inDays(-60) }, now)).toEqual({ kind: "expired" });
  });

  it("is canceled", () => {
    expect(subscriptionState({ status: "canceled", trialEndsAt: inDays(3) }, now)).toEqual({ kind: "canceled" });
  });
});
