// app/(tabs)/_layout.tsx
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { F } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';

function ThemedTabs() {
  const { C } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: C.surface,
          borderTopColor: C.border,
          borderTopWidth: 1,
          height: 58,
          paddingBottom: 8,
          paddingTop: 4,
        },
        tabBarActiveTintColor:   C.amber,
        tabBarInactiveTintColor: C.dim,
        tabBarLabelStyle: {
          fontFamily: F.mono,
          fontSize: 9,
          letterSpacing: 2,
        },
      }}
    >
      <Tabs.Screen
        name="auto"
        options={{
          title: 'AUTO',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="radio-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="manual"
        options={{
          title: 'MANUAL',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="game-controller-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

export default function TabLayout() {
  return <ThemedTabs />;
}
