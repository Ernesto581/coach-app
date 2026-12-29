import { describe, expect, it } from "vitest";
import { certificateExpired, healthStatus, PARQ_QUESTIONS, positiveAnswers, type HealthRecord, type ParqAnswers } from "./health";

const today = "2026-12-29";
const allNo = Object.fromEntries(PARQ_QUESTIONS.map((q) => [q.id, false])) as ParqAnswers;
const record = (answers: ParqAnswers): HealthRecord => ({
  answers,
  conditions: "",
  medication: "",
  emergencyName: "",
  emergencyPhone: "",
  updatedAt: "2026-12-01T00:00:00Z",
});
const certificate = (issuedOn: string) => ({ issuedOn, filePath: "s/x.pdf" });

describe("certificateExpired", () => {
  it("lasts one year from its date", () => {
    expect(certificateExpired("2025-12-30", today)).toBe(false);
    expect(certificateExpired("2025-12-29", today)).toBe(true);
  });
});

describe("healthStatus", () => {
  it("is missing without a complete questionnaire", () => {
    expect(healthStatus({ record: null, certificate: null }, today)).toBe("missing");
    expect(healthStatus({ record: record({ heart: false }), certificate: null }, today)).toBe("missing");
  });

  it("is ok when every answer is no, even without a certificate", () => {
    expect(healthStatus({ record: record(allNo), certificate: null }, today)).toBe("ok");
  });

  it("asks for a valid certificate after any yes", () => {
    const yes = record({ ...allNo, bones: true });
    expect(healthStatus({ record: yes, certificate: null }, today)).toBe("needs-certificate");
    expect(healthStatus({ record: yes, certificate: certificate("2025-01-10") }, today)).toBe("needs-certificate");
    expect(healthStatus({ record: yes, certificate: certificate("2026-06-10") }, today)).toBe("ok");
  });

  it("flags an old certificate when every answer is no", () => {
    expect(healthStatus({ record: record(allNo), certificate: certificate("2025-01-10") }, today)).toBe("expired");
  });
});

describe("positiveAnswers", () => {
  it("lists only the questions answered yes", () => {
    expect(positiveAnswers({ ...allNo, bones: true })).toEqual([PARQ_QUESTIONS[4].text]);
  });
});
