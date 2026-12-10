import type { CoachRepository } from "@/application/ports";
import { mockRepository } from "@/infrastructure/mock/mockRepository";
import { createSupabaseRepository } from "@/infrastructure/supabase/supabaseRepository";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Single wiring point: Supabase when configured, offline mock otherwise. */
export const repository: CoachRepository = url && key ? createSupabaseRepository(url, key) : mockRepository;
export const usingMockData = !(url && key);
