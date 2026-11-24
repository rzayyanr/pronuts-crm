export type ThemeId = "pronuts" | "abu";

export interface ThemeOption {
  id: ThemeId;
  label: string;
  primary: string;
  surface: string;
}

/**
 * Dua mode warna, mengikuti dua kolom di berkas Figma:
 * wireframe abu-abu dan versi warna brand PRONUTS.
 */
export const THEMES: ThemeOption[] = [
  { id: "pronuts", label: "Warna PRONUTS", primary: "#5a6c32", surface: "#fbf8f0" },
  { id: "abu", label: "Abu wireframe", primary: "#475569", surface: "#f1f3f7" },
];

export const DEFAULT_THEME: ThemeId = "pronuts";

const STORAGE_KEY = "prontus.crm.theme";

/** Nama mode dari versi sebelumnya dipetakan ke dua mode ini. */
const LEGACY: Record<string, ThemeId> = {
  zaitun: "pronuts",
  hijau: "pronuts",
  biru: "pronuts",
};

export function getStoredTheme(): ThemeId {
  if (typeof localStorage === "undefined") return DEFAULT_THEME;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return DEFAULT_THEME;
  const direct = THEMES.find((t) => t.id === raw);
  if (direct) return direct.id;
  return LEGACY[raw] ?? DEFAULT_THEME;
}

export function applyTheme(id: ThemeId): void {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = id;
  }
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(STORAGE_KEY, id);
  }
}

/** Dipanggil sebelum React dirender supaya tidak ada kedipan warna. */
export function initTheme(): ThemeId {
  const id = getStoredTheme();
  applyTheme(id);
  return id;
}
