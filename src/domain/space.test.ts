import { describe, expect, it } from "vitest";
import { accentInk, normalizeWhatsapp, slugError, slugify, spaceUpdateErrors } from "./space";

describe("accentInk", () => {
  it("uses dark text on light accents", () => {
    expect(accentInk("#f8dd1b")).toBe("#121519");
    expect(accentInk("#c6f432")).toBe("#121519");
  });

  it("uses white text on dark accents", () => {
    expect(accentInk("#1d4ed8")).toBe("#ffffff");
    expect(accentInk("#7c1d6f")).toBe("#ffffff");
  });
});

describe("slugify", () => {
  it("builds a url-safe slug from a brand name", () => {
    expect(slugify("Santix")).toBe("santix");
    expect(slugify("  Entrená con Ana Pérez! ")).toBe("entrena-con-ana-perez");
    expect(slugify("Fit--Club__2026")).toBe("fit-club-2026");
  });
});

describe("slugError", () => {
  it("accepts valid slugs", () => {
    expect(slugError("santix")).toBeNull();
    expect(slugError("ana-perez-fit")).toBeNull();
  });

  it("rejects bad shapes", () => {
    expect(slugError("ab")).toBe("length");
    expect(slugError("-ana")).toBe("format");
    expect(slugError("Ana")).toBe("format");
    expect(slugError("ana perez")).toBe("format");
  });

  it("rejects names used by the app's own pages", () => {
    expect(slugError("login")).toBe("reserved");
    expect(slugError("coach")).toBe("reserved");
    expect(slugError("signup")).toBe("reserved");
  });
});

describe("spaceUpdateErrors", () => {
  const valid = {
    displayName: "Santix",
    trainerName: "Lawrie Santiago",
    tagline: "Entrenamiento personalizado",
    whatsapp: "5491122334455",
    accentColor: "#f8dd1b",
  };

  it("accepts a valid update", () => {
    expect(spaceUpdateErrors(valid)).toEqual({});
  });

  it("flags each invalid field", () => {
    expect(
      spaceUpdateErrors({ displayName: "S", trainerName: "x".repeat(81), tagline: "x".repeat(161), whatsapp: "+54 11", accentColor: "yellow" }),
    ).toEqual({ displayName: "length", trainerName: "length", tagline: "length", whatsapp: "format", accentColor: "format" });
  });

  it("allows an empty WhatsApp number", () => {
    expect(spaceUpdateErrors({ ...valid, whatsapp: "" })).toEqual({});
  });
});

describe("normalizeWhatsapp", () => {
  it("keeps only digits", () => {
    expect(normalizeWhatsapp("+54 9 11 2233-4455")).toBe("5491122334455");
  });
});
