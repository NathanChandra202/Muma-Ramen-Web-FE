import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { settings as settingsApi } from '../api';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    store_name: 'Muma Ramen',
    store_logo: '',
    primary_color: '',
    secondary_color: '',
  });

  const refreshSettings = useCallback(() => {
    return settingsApi.get()
      .then(res => {
        const s = res.settings || res;
        const primary = s.primary_color || '';
        const secondary = s.secondary_color || '';

        setSettings({
          store_name: s.store_name || 'Muma Ramen',
          store_logo: s.store_logo || '',
          primary_color: primary,
          secondary_color: secondary,
        });

        // Inject CSS custom properties ke root agar semua class Tailwind
        // yang pakai var(--color-primary) ikut berubah
        if (primary && /^#[0-9A-Fa-f]{6}$/.test(primary)) {
          document.documentElement.style.setProperty('--color-primary', hexToHsl(primary));
        }
        if (secondary && /^#[0-9A-Fa-f]{6}$/.test(secondary)) {
          document.documentElement.style.setProperty('--color-secondary', hexToHsl(secondary));
        }
      })
      .catch(() => {}); // silent fail, pakai default
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ ...settings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);

// Helper: #RRGGBB → "hsl(H, S%, L%)" string untuk CSS variable
function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}
