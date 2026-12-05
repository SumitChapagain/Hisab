import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { getDatabase, initDatabase } from './data/database';

export type ThemeMode = 'light' | 'dark';
export type AppThemeColors = {
  background: string;
  surface: string;
  text: string;
  secondary: string;
  border: string;
  primary: string;
  primarySoft: string;
  success: string;
  danger: string;
  warning: string;
  tab: string;
  statusBar: 'dark' | 'light';
};

const light: AppThemeColors = {
  background: '#F7F8FC', surface: '#FFFFFF', text: '#171923', secondary: '#777E90', border: '#E7E9F2', primary: '#5146E5', primarySoft: '#F0EFFF', success: '#16A36A', danger: '#EF4444', warning: '#F59E0B', tab: '#FFFFFF', statusBar: 'dark' as const,
};

const dark: AppThemeColors = {
  background: '#11131A', surface: '#1B1E28', text: '#F7F8FC', secondary: '#A9AEBD', border: '#303442', primary: '#7C72F2', primarySoft: '#2A2847', success: '#35C983', danger: '#F87171', warning: '#FBBF24', tab: '#1B1E28', statusBar: 'light' as const,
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
