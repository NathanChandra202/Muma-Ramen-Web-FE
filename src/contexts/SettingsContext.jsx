import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { settings as settingsApi } from '../api';

const SettingsContext = createContext(null);

const DEFAULT_PRIMARY = '#C8102E';
const DEFAULT_SECONDARY = '#A60D25';
const DEFAULT_STORE_NAME = 'Bakmie Sa Wan';

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    store_name: DEFAULT_STORE_NAME,
    store_logo: '',
    primary_color: DEFAULT_PRIMARY,
    secondary_color: DEFAULT_SECONDARY,
    logoVersion: Date.now(),
  });

  const applyThemeColors = (primary, secondary) => {
    const resolvedPrimary = /^#[0-9A-Fa-f]{6}$/.test(primary) ? primary : DEFAULT_PRIMARY;
    const resolvedSecondary = /^#[0-9A-Fa-f]{6}$/.test(secondary) ? secondary : DEFAULT_SECONDARY;
    document.documentElement.style.setProperty('--color-primary', hexToHsl(resolvedPrimary));
    document.documentElement.style.setProperty('--color-secondary', hexToHsl(resolvedSecondary));
  };

  const refreshSettings = useCallback(() => {
    return settingsApi.get()
      .then(res => {
        const s = res.settings || res;
        const storeName = s.store_name || DEFAULT_STORE_NAME;
        const primary = s.primary_color || DEFAULT_PRIMARY;
        const secondary = s.secondary_color || DEFAULT_SECONDARY;

        setSettings({
          store_name: storeName,
          store_logo: s.store_logo || '',
          primary_color: primary,
          secondary_color: secondary,
          logoVersion: Date.now(),
        });

        document.title = `${storeName} — Autentik Bakmie Khas Jawa`;
        applyThemeColors(primary, secondary);
      })
      .catch(() => {
        applyThemeColors(DEFAULT_PRIMARY, DEFAULT_SECONDARY);
      }); // silent fail, pakai default
  }, []);

  useEffect(() => {
    applyThemeColors(DEFAULT_PRIMARY, DEFAULT_SECONDARY);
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
