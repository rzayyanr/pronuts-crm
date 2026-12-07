import { useSyncExternalStore } from "react";
import { THEMES } from "../lib/theme";
import { setTheme, subscribeTheme, themeSnapshot } from "../lib/themeStore";

export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const theme = useSyncExternalStore(subscribeTheme, themeSnapshot, themeSnapshot);

  return (
    <div className="theme-switch">
      {!compact ? <span className="label">Tema</span> : null}
      <div className="theme-swatches">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            className="swatch"
            aria-pressed={theme === t.id}
            aria-label={`Mode warna ${t.label}`}
            title={t.label}
            onClick={() => setTheme(t.id)}
          >
            <i
              style={{
                background: `linear-gradient(135deg, ${t.primary} 0 55%, ${t.surface} 55% 100%)`,
              }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
