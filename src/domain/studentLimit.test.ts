import { describe, expect, it } from "vitest";
import { maxStudents, studentUsage } from "./studentLimit";

describe("maxStudents", () => {
  it("adds a 10% margin, rounded up", () => {
    expect([10, 25, 50].map(maxStudents)).toEqual([11, 28, 55]);
  });

  it("has no maximum when unlimited", () => {
    expect(maxStudents(null)).toBeNull();
  });
});

describe("studentUsage", () => {
  it("is ok up to the tier, margin above it and full at the maximum", () => {
    expect(studentUsage(25, 25)).toBe("ok");
    expect(studentUsage(26, 25)).toBe("margin");
    expect(studentUsage(27, 25)).toBe("margin");
    expect(studentUsage(28, 25)).toBe("full");
    expect(studentUsage(40, 25)).toBe("full");
  });

  it("is always ok when unlimited", () => {
    expect(studentUsage(900, null)).toBe("ok");
  });
});
