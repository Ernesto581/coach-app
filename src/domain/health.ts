import { todayIso } from "./membership";

/** Readiness questionnaire (PAR-Q style). Ids are stored; never reuse one for a different question. */
export const PARQ_QUESTIONS = [
  { id: "heart", text: "¿Algún médico te dijo que tenés un problema del corazón?" },
  { id: "chest_effort", text: "¿Sentís dolor en el pecho cuando hacés actividad física?" },
  { id: "chest_rest", text: "¿Tuviste dolor en el pecho en reposo durante el último mes?" },
  { id: "dizziness", text: "¿Perdés el equilibrio por mareos o te desmayaste alguna vez?" },
  { id: "bones", text: "¿Tenés un problema de huesos o articulaciones que el ejercicio pueda empeorar?" },
  { id: "pressure", text: "¿Tomás medicación para la presión o el corazón?" },
  { id: "other", text: "¿Hay algún otro motivo por el que no deberías entrenar (por ejemplo, un embarazo)?" },
] as const;

export type ParqId = (typeof PARQ_QUESTIONS)[number]["id"];

export type ParqAnswers = Partial<Record<ParqId, boolean>>;

export interface HealthRecord {
  /** `true` = yes. */
  answers: ParqAnswers;
  conditions: string;
  medication: string;
  emergencyName: string;
  emergencyPhone: string;
  /** ISO timestamp of the last edit. */
  updatedAt: string;
}

export type HealthRecordInput = Omit<HealthRecord, "updatedAt">;

export interface MedicalCertificate {
  /** ISO date (YYYY-MM-DD) printed on the certificate. */
  issuedOn: string;
  filePath: string;
}

export interface StudentHealth {
  record: HealthRecord | null;
  certificate: MedicalCertificate | null;
}

export const CERTIFICATE_MAX_BYTES = 5 * 1024 * 1024;
export const CERTIFICATE_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function isComplete(answers: ParqAnswers): answers is Record<ParqId, boolean> {
  return PARQ_QUESTIONS.every((q) => typeof answers[q.id] === "boolean");
}

export function positiveAnswers(answers: ParqAnswers): string[] {
  return PARQ_QUESTIONS.filter((q) => answers[q.id]).map((q) => q.text);
}

/** A certificate is valid for one year from its date. */
export function certificateExpired(issuedOn: string, today: string = todayIso()): boolean {
  const [y, m, d] = issuedOn.split("-");
  return today >= `${Number(y) + 1}-${m}-${d}`;
}

/**
 * `needs-certificate`: answered yes to something and has no valid certificate.
 * `expired`: nothing to worry about in the answers, but the certificate is over a year old.
 */
export type HealthStatus = "missing" | "needs-certificate" | "expired" | "ok";

export function healthStatus({ record, certificate }: StudentHealth, today: string = todayIso()): HealthStatus {
  if (!record || !isComplete(record.answers)) return "missing";
  const expired = certificate !== null && certificateExpired(certificate.issuedOn, today);
  if (positiveAnswers(record.answers).length > 0 && (!certificate || expired)) return "needs-certificate";
  return expired ? "expired" : "ok";
}
