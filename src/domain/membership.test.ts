import { describe, expect, it } from "vitest";
import { membershipStatus, renewMembership } from "./membership";

const today = new Date(2026, 11, 11); // 11 Dec 2026

describe("membershipStatus", () => {
  it("classifies by days left", () => {
    expect(membershipStatus("2026-12-10", today)).toBe("overdue");
    expect(membershipStatus("2026-12-11", today)).toBe("due-soon");
    expect(membershipStatus("2026-12-16", today)).toBe("due-soon");
    expect(membershipStatus("2026-12-17", today)).toBe("active");
  });
});

describe("renewMembership", () => {
  it("adds a month to a due date still in the future", () => {
    expect(renewMembership("2026-12-20", today)).toBe("2027-01-20");
  });

  it("counts from today when overdue or missing", () => {
    expect(renewMembership("2026-11-01", today)).toBe("2027-01-11");
    expect(renewMembership(null, today)).toBe("2027-01-11");
  });

  it("clamps month-end days", () => {
    expect(renewMembership("2027-01-31", today)).toBe("2027-02-28");
  });
});
