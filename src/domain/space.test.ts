import { describe, expect, it } from "vitest";
import { accentInk, slugError, slugify } from "./space";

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
