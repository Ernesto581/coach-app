import type { Subscription } from "@/domain/subscription";
import type { StudentHealth } from "@/domain/health";
import type { Space } from "@/domain/space";
import type { Plan, ProgressEntry, Routine, Student, User, WorkoutLog } from "@/domain/types";

/** ISO date `offsetDays` from today, so demo statuses stay meaningful. */
function relativeDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Weekly progress series ending today. */
function series(start: number, weeklyDelta: number, weeks: number, waistStart?: number): ProgressEntry[] {
  return Array.from({ length: weeks }, (_, i) => ({
    date: relativeDate((i - weeks + 1) * 7),
    weightKg: Math.round((start + weeklyDelta * i + (i % 3 === 1 ? 0.3 : 0)) * 10) / 10,
    waistCm: waistStart === undefined ? undefined : Math.round((waistStart - 0.5 * i) * 10) / 10,
  }));
}

export const DEMO_PASSWORD = "demo123";

/** Demo sessions logged `daysAgo` days back, newest first. */
function workouts(daysAgo: number[], dayLabel: string): WorkoutLog[] {
  return daysAgo.map((d) => ({ date: relativeDate(-d), dayLabel, exercises: [] }));
}

export const DEMO_COACH_ID = "u-coach";

export const spaces: Space[] = [
  {
    coachId: DEMO_COACH_ID,
    slug: "santix",
    displayName: "Santix",
    trainerName: "Lawrie Santiago",
    tagline: "Entrenamiento personalizado, presencial y online",
    whatsapp: "",
    accentColor: "#f8dd1b",
    logoUrl: "/brand/santix-logo.png",
  },
];

/** Demo subscription per coach id. */
export const subscriptions: Record<string, Subscription> = {
  [DEMO_COACH_ID]: { status: "trialing", trialEndsAt: new Date(Date.now() + 9 * 86_400_000).toISOString(), studentLimit: 25 },
};

export const users: User[] = [
  { id: "u-coach", email: "santiago@demo.test", role: "coach", name: "Santiago" },
  { id: "u-admin", email: "admin@demo.test", role: "admin", name: "Admin" },
  { id: "u-lucia", email: "lucia@demo.test", role: "student", name: "Lucía Fernández" },
  { id: "u-martina", email: "martina@demo.test", role: "student", name: "Martina Gómez" },
  { id: "u-camila", email: "camila@demo.test", role: "student", name: "Camila Ruiz" },
];

export const plans: Plan[] = [
  {
    id: "free",
    name: "Gratis",
    monthlyPrice: 0,
    features: ["Registrá tus entrenos y tu peso", "Historial y progreso desde el día uno", "Rutinas genéricas listas para usar"],
  },
  {
    id: "self",
    name: "Autogestión",
    monthlyPrice: 20000,
    features: ["Todo lo del plan Gratis", "Plantillas y rutinas extra", "Herramientas para entrenar de forma autónoma"],
  },
  {
    id: "online",
    name: "Planificación Online",
    monthlyPrice: 40000,
    highlighted: true,
    features: ["Tu entrenador diseña tu plan", "Guía y ajustes en cada etapa", "Seguimiento 1 a 1"],
  },
  {
    id: "elite",
    name: "Élite",
    monthlyPrice: null,
    priceLabel: "Consultar",
    features: ["Entrenamiento presencial personalizado", "Grupos reducidos", "Running: progresión sin lesiones"],
  },
];

const strengthRoutine: Routine = {
  title: "Fuerza e hipertrofia — 3 días",
  days: [
    {
      label: "Día 1",
      focus: "Tren inferior",
      exercises: [
        { name: "Sentadilla", sets: 4, reps: "8-10", weightKg: 40 },
        { name: "Hip thrust", sets: 4, reps: "10-12", weightKg: 60 },
        { name: "Estocadas caminando", sets: 3, reps: "12 por pierna", weightKg: 8 },
        { name: "Plancha", sets: 3, reps: "40 s" },
      ],
    },
    {
      label: "Día 2",
      focus: "Tren superior",
      exercises: [
        { name: "Press de banca con mancuernas", sets: 4, reps: "10", weightKg: 10 },
        { name: "Remo con barra", sets: 4, reps: "10", weightKg: 30 },
        { name: "Press militar", sets: 3, reps: "10", weightKg: 7 },
        { name: "Jalón al pecho", sets: 3, reps: "12", weightKg: 35 },
      ],
    },
    {
      label: "Día 3",
      focus: "Full body + core",
      exercises: [
        { name: "Peso muerto rumano", sets: 4, reps: "10", weightKg: 35 },
        { name: "Sentadilla búlgara", sets: 3, reps: "10 por pierna", weightKg: 6 },
        { name: "Flexiones", sets: 3, reps: "Al fallo" },
        { name: "Dead bug", sets: 3, reps: "12", notes: "Controlar la zona lumbar" },
      ],
    },
  ],
};

const runningRoutine: Routine = {
  title: "Running — base aeróbica",
  days: [
    { label: "Día 1", focus: "Rodaje suave", exercises: [{ name: "Trote continuo", sets: 1, reps: "30 min", notes: "Ritmo conversacional" }] },
    {
      label: "Día 2",
      focus: "Fuerza para corredoras",
      exercises: [
        { name: "Sentadilla goblet", sets: 3, reps: "12", weightKg: 12 },
        { name: "Elevación de talones", sets: 3, reps: "15" },
      ],
    },
    { label: "Día 3", focus: "Intervalos", exercises: [{ name: "Pasadas de 400 m", sets: 6, reps: "1", notes: "Pausa 90 s" }] },
  ],
};

export const students: Student[] = [
  {
    id: "s-lucia",
    userId: "u-lucia",
    name: "Lucía Fernández",
    goal: "Bajar grasa y ganar fuerza",
    planId: "online",
    membershipDueDate: relativeDate(18),
    routine: strengthRoutine,
    progress: series(68, -0.4, 10, 82),
    workouts: workouts([1, 3, 5, 8, 10], "Día 1"),
  },
  {
    id: "s-martina",
    userId: "u-martina",
    name: "Martina Gómez",
    goal: "Correr 10 km",
    planId: "self",
    membershipDueDate: relativeDate(3),
    routine: runningRoutine,
    progress: series(61, -0.15, 8),
    workouts: workouts([6, 9, 13], "Día 1"),
  },
  {
    id: "s-camila",
    userId: "u-camila",
    name: "Camila Ruiz",
    goal: "Ganar masa muscular",
    planId: "online",
    membershipDueDate: relativeDate(-4),
    routine: strengthRoutine,
    progress: series(54, 0.25, 9),
    workouts: workouts([15, 20], "Día 1"),
  },
];

/** Demo health data per student id. */
export const health: Record<string, StudentHealth> = {
  "s-martina": {
    record: {
      answers: { heart: false, chest_effort: false, chest_rest: false, dizziness: false, bones: true, pressure: false, other: false },
      conditions: "Molestia en la rodilla derecha al bajar escaleras",
      medication: "",
      emergencyName: "Laura (hermana)",
      emergencyPhone: "",
      updatedAt: new Date().toISOString(),
    },
    certificate: null,
  },
};
