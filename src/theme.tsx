import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { getDatabase, initDatabase } from './data/database';

export type ThemeMode = 'light' | 'dark';
export type AppThemeColors = {
  brand: string;
  background: string;
  surface: string;
  text: string;
  secondary: string;
  border: string;
  primary: string;
  primarySoft: string;
  accent: string;
  success: string;
  danger: string;
  warning: string;
  tab: string;
  statusBar: 'dark' | 'light';
};

const light: AppThemeColors = {
  brand: '#023F25', background: '#F8F5EA', surface: '#FFFCF3', text: '#193A2B', secondary: '#718174', border: '#E4E8DE', primary: '#075C3B', primarySoft: '#E4EFE7', accent: '#E7AE2D', success: '#28835A', danger: '#C85048', warning: '#E7AE2D', tab: '#FFFCF3', statusBar: 'dark' as const,
};

const dark: AppThemeColors = {
  brand: '#023F25', background: '#0C1C16', surface: '#142A20', text: '#F7F1E2', secondary: '#AFBEAF', border: '#2D4535', primary: '#237B4C', primarySoft: '#203B2D', accent: '#F2BB3B', success: '#58BD82', danger: '#F07C73', warning: '#F2BB3B', tab: '#142A20', statusBar: 'light' as const,
};

const ThemeContext = createContext<{ mode: ThemeMode; colors: AppThemeColors; setMode: (mode: ThemeMode) => void }>({
  mode: 'light',
  colors: light,
  setMode: (_mode: ThemeMode) => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemMode = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(systemMode === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    initDatabase().then(async () => {
      const db = await getDatabase();
      const saved = await db.getFirstAsync<{ value: string }>("SELECT value FROM app_settings WHERE key = 'theme'");
      if (saved?.value === 'light' || saved?.value === 'dark') setModeState(saved.value);
    });
  }, []);

  const setMode = (nextMode: ThemeMode) => {
    setModeState(nextMode);
    getDatabase().then((db) => db.runAsync("INSERT INTO app_settings (key, value) VALUES ('theme', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", nextMode));
  };

  const value = useMemo(() => ({ mode, colors: mode === 'dark' ? dark : light, setMode }), [mode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
