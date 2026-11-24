import { useState } from "react";
import { THEMES, applyTheme, getStoredTheme, type ThemeId } from "../lib/theme";

export function ThemeSwitch() {
  const [theme, setTheme] = useState<ThemeId>(() => getStoredTheme());

  const choose = (id: ThemeId) => {
    applyTheme(id);
    setTheme(id);
  };

  return (
    <div className="theme-switch">
      <span className="label">Warna</span>
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          className="swatch"
          aria-pressed={theme === t.id}
          aria-label={`Mode warna ${t.label}`}
          title={t.label}
          onClick={() => choose(t.id)}
        >
          <i
            style={{
              background: `linear-gradient(135deg, ${t.primary} 0 55%, ${t.surface} 55% 100%)`,
            }}
          />
        </button>
      ))}
    </div>
  );
}
