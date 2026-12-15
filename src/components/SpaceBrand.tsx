import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { accentInk, type Space } from "@/domain/space";

/** CSS variables that recolor the accent for one trainer's space. */
export function spaceThemeVars(space: Pick<Space, "accentColor">): CSSProperties {
  return { "--accent": space.accentColor, "--accent-ink": accentInk(space.accentColor) } as CSSProperties;
}

export function SpaceTheme({ space, children }: { space: Space; children: ReactNode }) {
  return <div style={spaceThemeVars(space)}>{children}</div>;
}

/** The trainer's logo, or their name when no logo was uploaded. */
export function SpaceLogo({ space, size = "sm" }: { space: Space; size?: "sm" | "lg" }) {
  if (space.logoUrl) {
    return (
      <Image
        src={space.logoUrl}
        width={600}
        height={214}
        unoptimized
        priority
        alt={space.trainerName ? `${space.displayName} · ${space.trainerName}` : space.displayName}
        className={size === "lg" ? "h-auto max-h-28 w-64 object-contain" : "h-10 w-auto object-contain"}
      />
    );
  }
  return (
    <span className={`font-display font-bold italic tracking-wide ${size === "lg" ? "text-5xl" : "text-2xl"}`}>
      {space.displayName}
    </span>
  );
}
