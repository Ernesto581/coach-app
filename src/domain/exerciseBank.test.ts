import { describe, expect, it } from "vitest";
import { BUILT_IN_EXERCISES, hasExercise, isValidExerciseName, searchExercises } from "./exerciseBank";

const names = (query: string, group: Parameters<typeof searchExercises>[2] = null) =>
  searchExercises(BUILT_IN_EXERCISES, query, group).map((e) => e.name);

describe("BUILT_IN_EXERCISES", () => {
  it("has no repeated names", () => {
    const all = BUILT_IN_EXERCISES.map((e) => e.name.toLowerCase());
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("searchExercises", () => {
  it("ignores accents, case and word order", () => {
    expect(names("BULGARA")).toEqual(["Sentadilla búlgara"]);
    expect(names("barra banca")).toEqual(["Press de banca con barra"]);
  });

  it("filters by group and combines it with the text", () => {
    expect(searchExercises(BUILT_IN_EXERCISES, "", "core").every((e) => e.group === "core")).toBe(true);
    expect(names("plancha", "legs")).toEqual([]);
  });

  it("includes the trainer's own exercises", () => {
    const own = { id: "1", name: "Remo Santix", group: "back" as const };
    expect(searchExercises([...BUILT_IN_EXERCISES, own], "santix", null)).toEqual([own]);
  });
});

describe("hasExercise", () => {
  it("matches the full name without accents", () => {
    expect(hasExercise(BUILT_IN_EXERCISES, " sentadilla bulgara ")).toBe(true);
    expect(hasExercise(BUILT_IN_EXERCISES, "sentadilla")).toBe(false);
  });
});

describe("isValidExerciseName", () => {
  it("requires 2 to 80 characters", () => {
    expect([" a ", "ab", "x".repeat(80), "x".repeat(81)].map(isValidExerciseName)).toEqual([false, true, true, false]);
  });
});
