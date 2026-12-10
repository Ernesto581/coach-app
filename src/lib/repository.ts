import type { CoachRepository } from "@/application/ports";
import { mockRepository } from "@/infrastructure/mock/mockRepository";

/** Single wiring point: swap the mock adapter for a real one here. */
export const repository: CoachRepository = mockRepository;
