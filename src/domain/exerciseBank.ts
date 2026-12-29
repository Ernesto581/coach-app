/** Ids are stored in coach_exercises.muscle_group. */
export const MUSCLE_GROUPS = {
  legs: "Piernas",
  glutes: "Glúteos",
  chest: "Pecho",
  back: "Espalda",
  shoulders: "Hombros",
  arms: "Brazos",
  core: "Core",
  cardio: "Cardio",
  mobility: "Movilidad",
} as const;

export type MuscleGroup = keyof typeof MUSCLE_GROUPS;

export interface BankExercise {
  name: string;
  group: MuscleGroup;
  /** Present only on exercises the trainer added. */
  id?: string;
}

const NAMES: Record<MuscleGroup, string[]> = {
  legs: [
    "Sentadilla con barra", "Sentadilla frontal", "Sentadilla goblet", "Sentadilla búlgara", "Sentadilla sumo",
    "Sentadilla con salto", "Sentadilla en Smith", "Sentadilla hack", "Prensa de piernas", "Prensa a una pierna",
    "Estocadas caminando", "Estocadas hacia atrás", "Estocada lateral", "Subida al cajón", "Sillón de cuádriceps",
    "Camilla de isquios acostada", "Curl de isquios sentado", "Curl nórdico", "Peso muerto rumano",
    "Peso muerto convencional", "Peso muerto a una pierna", "Aductores en máquina", "Elevación de talones de pie",
    "Elevación de talones sentada", "Sentadilla isométrica en pared",
  ],
  glutes: [
    "Hip thrust con barra", "Hip thrust a una pierna", "Hip thrust en máquina", "Puente de glúteos",
    "Puente de glúteos a una pierna", "Patada de glúteo en polea", "Patada de glúteo en cuadrupedia",
    "Abducción en máquina", "Abducción de cadera con banda", "Abducción en polea", "Almeja con banda",
    "Caminata lateral con banda", "Peso muerto sumo", "Pull through en polea", "Hidrante",
  ],
  chest: [
    "Press de banca con barra", "Press de banca con mancuernas", "Press inclinado con barra",
    "Press inclinado con mancuernas", "Press declinado", "Press de pecho en máquina", "Aperturas con mancuernas",
    "Aperturas en máquina", "Cruce de poleas", "Flexiones de brazos", "Flexiones con rodillas apoyadas",
    "Flexiones con manos elevadas", "Fondos en paralelas",
  ],
  back: [
    "Dominadas", "Dominadas asistidas", "Dominadas supinas", "Jalón al pecho", "Jalón con agarre cerrado",
    "Remo con barra", "Remo con mancuerna a una mano", "Remo en polea baja", "Remo en máquina", "Remo en barra T",
    "Remo invertido", "Remo con banda", "Pullover en polea", "Extensión lumbar", "Buenos días",
  ],
  shoulders: [
    "Press militar con barra", "Press de hombros con mancuernas", "Press Arnold", "Press de hombros en máquina",
    "Elevaciones laterales", "Elevaciones laterales en polea", "Elevaciones frontales", "Pájaros con mancuernas",
    "Aperturas posteriores en máquina", "Face pull", "Remo al mentón", "Encogimientos de hombros",
    "Rotación externa con banda",
  ],
  arms: [
    "Curl de bíceps con barra", "Curl de bíceps con mancuernas", "Curl martillo", "Curl en banco Scott",
    "Curl concentrado", "Curl en polea", "Extensión de tríceps en polea", "Extensión de tríceps con soga",
    "Press francés", "Extensión de tríceps sobre la cabeza", "Patada de tríceps", "Fondos en banco",
    "Press de banca con agarre cerrado", "Curl de muñeca",
  ],
  core: [
    "Plancha", "Plancha lateral", "Plancha con toque de hombros", "Dead bug", "Bird dog", "Abdominales cortos",
    "Abdominal bicicleta", "Elevación de piernas", "Elevación de rodillas colgada", "Hollow hold", "Giro ruso",
    "Press Pallof", "Rueda abdominal", "Abdominales en polea", "Escaladores", "Caminata del granjero",
  ],
  cardio: [
    "Cinta: caminata", "Cinta: caminata inclinada", "Trote continuo", "Pasadas de 400 m", "Bicicleta fija",
    "Elíptico", "Remo ergómetro", "Escaladora", "Saltar la soga", "Burpees", "Jumping jacks", "Skipping",
    "Saltos al cajón", "Swing con kettlebell", "Battle ropes", "Empuje de trineo",
  ],
  mobility: [
    "Gato-vaca", "Movilidad de cadera 90/90", "Movilidad de tobillo en pared", "Rotación torácica en cuadrupedia",
    "Apertura torácica acostada", "Estiramiento de flexores de cadera", "Estiramiento de isquios",
    "Estiramiento de cuádriceps", "Estiramiento de glúteo", "Estiramiento de pectoral en pared", "Postura del niño",
    "Perro boca abajo", "El mejor estiramiento del mundo", "Círculos de hombros con banda", "Sentadilla profunda sostenida",
  ],
};

export const BUILT_IN_EXERCISES: BankExercise[] = (Object.keys(NAMES) as MuscleGroup[]).flatMap((group) =>
  NAMES[group].map((name) => ({ name, group })),
);

/** Lowercase, without accents, so "gluteo" finds "glúteo". */
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Every word must appear in the name, in any order. Results are sorted by name. */
export function searchExercises(all: BankExercise[], query: string, group: MuscleGroup | null): BankExercise[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return all
    .filter((e) => (group === null || e.group === group) && words.every((w) => normalize(e.name).includes(w)))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export function hasExercise(all: BankExercise[], name: string): boolean {
  return all.some((e) => normalize(e.name) === normalize(name));
}

export function isValidExerciseName(name: string): boolean {
  const length = name.trim().length;
  return length >= 2 && length <= 80;
}
