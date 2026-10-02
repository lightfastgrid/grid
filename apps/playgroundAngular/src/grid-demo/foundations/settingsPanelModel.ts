import type { GridThemeBase } from "@lightfastgrid/core";

/** User-facing theme preference in Settings (System follows OS). */
export type DemoThemePreference = "light" | "dark" | "system";

/** Manual demo overlay selection in Settings (null = hide / automatic). */
export type DemoOverlayKind =
  | "loading"
  | "noRows"
  | "noMatchingRows"
  | null;

export type DemoSettingsSnapshot = {
  groupedHeadersEnabled: boolean;
  floatingFiltersEnabled: boolean;
  paginationEnabled: boolean;
  themePreference: DemoThemePreference;
  demoOverlayKind: DemoOverlayKind;
};

export const DEFAULT_DEMO_SETTINGS: DemoSettingsSnapshot = {
  groupedHeadersEnabled: false,
  floatingFiltersEnabled: true,
  paginationEnabled: true,
  themePreference: "dark",
  demoOverlayKind: null,
};

export const DEMO_THEME_OPTIONS = [
  { value: "light" as const, label: "Light" },
  { value: "dark" as const, label: "Dark" },
  { value: "system" as const, label: "System" },
] as const;

export const DEMO_OVERLAY_OPTIONS = [
  {
    value: "loading" as const,
    label: "Show loading overlay",
  },
  {
    value: "noRows" as const,
    label: "Show no-rows overlay",
  },
  {
    value: "noMatchingRows" as const,
    label: "Show no-matching rows overlay",
  },
  {
    value: null,
    label: "Hide overlay",
  },
] as const;

/** Resolve Light/Dark/System → concrete grid `theme.base`. */
export function resolveDemoThemeBase(
  preference: DemoThemePreference,
  prefersDark: boolean,
): GridThemeBase {
  if (preference === "system") {
    return prefersDark ? "dark" : "light";
  }
  return preference;
}

export function createDefaultDemoSettings(): DemoSettingsSnapshot {
  return { ...DEFAULT_DEMO_SETTINGS };
}
