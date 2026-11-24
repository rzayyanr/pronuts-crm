import { applyTheme, getStoredTheme, type ThemeId } from "./theme";

/**
 * Sumber tunggal untuk mode warna, supaya pemilih di sidebar dan di Pengaturan
 * selalu menunjukkan pilihan yang sama. Dibaca lewat useSyncExternalStore.
 */
type Listener = () => void;

const listeners = new Set<Listener>();
let cache: ThemeId | null = null;

function read(): ThemeId {
  if (cache === null) cache = getStoredTheme();
  return cache;
}

export function subscribeTheme(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function themeSnapshot(): ThemeId {
  return read();
}

export function setTheme(id: ThemeId): void {
  applyTheme(id);
  cache = id;
  for (const listener of listeners) listener();
}
