// components/HardwareButton.tsx
// Looks and feels like a physical hardware button
import * as Haptics from 'expo-haptics';
import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { C, F, R } from '../constants/theme';

type Variant = 'danger' | 'safe' | 'amber' | 'cyan' | 'ghost';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  active?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
};

const variantColors: Record<Variant, { bg: string; border: string; text: string; activeBg: string }> = {
  danger: { bg: C.redBg,   border: C.redBdr,   text: C.red,   activeBg: 'rgba(255,34,68,0.20)' },
  safe:   { bg: C.greenBg, border: C.greenBdr,  text: C.green, activeBg: 'rgba(0,255,136,0.18)' },
  amber:  { bg: C.amberBg, border: C.amberBdr,  text: C.amber, activeBg: 'rgba(255,170,0,0.18)' },
  cyan:   { bg: C.cyanBg,  border: C.cyanBdr,   text: C.cyan,  activeBg: 'rgba(0,204,255,0.18)' },
  ghost:  { bg: 'rgba(255,255,255,0.02)', border: C.border, text: C.dim, activeBg: 'rgba(255,255,255,0.05)' },
};

export function HardwareButton({
  label, onPress, variant = 'ghost', active = false,
  disabled = false, size = 'md',
}: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const vc = variantColors[variant];

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.95, useNativeDriver: true, speed: 50 }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30 }).start();
  };
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  const paddingV = size === 'lg' ? 16 : size === 'sm' ? 8 : 12;
  const fontSize = size === 'lg' ? 12 : size === 'sm' ? 8 : 10;

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        style={[
          s.btn,
          {
            backgroundColor: active ? vc.activeBg : vc.bg,
            borderColor: active ? vc.text : vc.border,
            paddingVertical: paddingV,
            opacity: disabled ? 0.35 : 1,
            // Bottom shadow for 3D depth
            shadowColor: active ? vc.text : 'transparent',
            shadowOpacity: 0,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 0,
          },
        ]}
      >
        {/* Top sheen line — makes it look raised */}
        <Animated.View
          style={[s.sheen, { backgroundColor: active ? vc.text + '22' : 'rgba(255,255,255,0.04)' }]}
        />
        <Text style={[s.label, { color: active ? vc.text : vc.text, fontSize, letterSpacing: fontSize > 10 ? 2 : 1.5 }]}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  btn: {
    borderWidth: 1,
    borderRadius: R.md,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  sheen: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 1,
  },
  label: {
    fontFamily: F.bold,
    textTransform: 'uppercase',
  },
});
