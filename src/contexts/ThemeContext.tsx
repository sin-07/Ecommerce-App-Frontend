import React, { createContext, useContext, useMemo } from 'react';
import { lightColors, ThemeColors } from '../constants/theme';

export type ThemeMode = 'light';

interface ThemeContextType {
  themeMode: ThemeMode;
  isDark: false;
  colors: ThemeColors;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType>({
  themeMode: 'light',
  isDark: false,
  colors: lightColors,
  setThemeMode: async () => {},
  toggleTheme: async () => {}
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const value = useMemo<ThemeContextType>(
    () => ({
      themeMode: 'light',
      isDark: false,
      colors: lightColors,
      setThemeMode: async () => {},
      toggleTheme: async () => {}
    }),
    []
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);

