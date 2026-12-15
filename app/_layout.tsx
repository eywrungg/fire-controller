// app/_layout.tsx
import { Slot } from 'expo-router';
import * as ExpoSplash from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { loadSavedUrl } from '../api/client';
import { SplashScreen } from '../components/SplashScreen';
import { FireLogProvider } from '../context/FireLogContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';

ExpoSplash.preventAutoHideAsync();

function InnerLayout() {
  const { C, mode } = useTheme();
  const [showCustomSplash, setShowCustomSplash] = useState(true);
  const finishSplash = useCallback(() => setShowCustomSplash(false), []);

  useEffect(() => {
    loadSavedUrl().then(() => {
      ExpoSplash.hideAsync();
    });
  }, []);

  return (
    <>
      <StatusBar
        style={mode === 'dark' ? 'light' : 'dark'}
        backgroundColor={C.bg}
      />
      <Slot />
      {showCustomSplash && (
        <SplashScreen onFinish={finishSplash} />
      )}
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <FireLogProvider>
        <InnerLayout />
      </FireLogProvider>
    </ThemeProvider>
  );
}
