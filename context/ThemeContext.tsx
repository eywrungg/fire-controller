// context/ThemeContext.tsx
import React, { createContext, useContext, useState } from 'react';
import { DARK, LIGHT, ThemeColors } from '../constants/theme';

type ThemeCtx = {
  mode: 'light' | 'dark';
  C: ThemeColors;
  toggle: () => void;
};

const ThemeContext = createContext<ThemeCtx>({
  mode: 'dark',
  C: DARK,
  toggle: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<'light' | 'dark'>('dark');
  const toggle = () => setMode(v => v === 'light' ? 'dark' : 'light');
  return (
    <ThemeContext.Provider value={{ mode, C: mode === 'dark' ? DARK : LIGHT, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
