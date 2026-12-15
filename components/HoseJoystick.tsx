// components/HoseJoystick.tsx — kept for auto.tsx or standalone use
// The manual screen now handles joystick internally via master PanResponder
import { Ionicons } from '@expo/vector-icons';
import React, { useRef } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { C, F, R } from '../constants/theme';

type Props = { angle: number; onAngleChange: (a: number) => void };

const PAD_SIZE  = 150;
const HANDLE_R  = 24;
const MAX_DRAG  = PAD_SIZE / 2 - HANDLE_R - 6;
const MIN_ANGLE = 30;
const MAX_ANGLE = 150;

export function HoseJoystick({ angle, onAngleChange }: Props) {
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder:  () => true,
      onPanResponderMove: (_, g) => {
        const dx = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, g.dx));
        pan.setValue({ x: dx, y: 0 });
        onAngleChange(Math.round(MIN_ANGLE + ((dx + MAX_DRAG) / (MAX_DRAG * 2)) * (MAX_ANGLE - MIN_ANGLE)));
      },
      onPanResponderRelease: () => {
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true, tension: 150, friction: 10 }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start();
      },
    })
  ).current;

  const onStep = (dir: -1 | 1) => onAngleChange(Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, angle + dir * 5)));
  const fillPct = ((angle - MIN_ANGLE) / (MAX_ANGLE - MIN_ANGLE)) * 100;

  return (
    <View style={s.wrap}>
      <View style={s.header}>
        <View style={s.titleRow}>
          <Ionicons name="water-outline" size={12} color={C.cyan} />
          <Text style={s.title}>Hose Direction</Text>
        </View>
        <View style={s.anglePill}>
          <Text style={s.angleVal}>{angle}°</Text>
        </View>
      </View>

      <View style={s.trackBg}>
        <View style={[s.trackFill, { width: `${fillPct}%` as any }]} />
      </View>

      <View style={s.row}>
        <Pressable style={s.stepBtn} onPress={() => onStep(-1)}>
          <Ionicons name="chevron-back" size={18} color={C.cyan} />
          <Text style={s.stepLabel}>−5°</Text>
        </Pressable>

        <View style={s.pad}>
          <View style={s.ringOuter} />
          <View style={s.ringInner} />
          <View style={s.trackLine} />
          <Animated.View
            style={[s.handle, { transform: [{ translateX: pan.x }, { translateY: pan.y }] }]}
            {...panResponder.panHandlers}
          />
        </View>

        <Pressable style={s.stepBtn} onPress={() => onStep(1)}>
          <Ionicons name="chevron-forward" size={18} color={C.cyan} />
          <Text style={s.stepLabel}>+5°</Text>
        </Pressable>
      </View>

      <Pressable style={s.centerBtn} onPress={() => onAngleChange(90)}>
        <Ionicons name="remove-outline" size={12} color={C.dim} />
        <Text style={s.centerLabel}>Center  90°</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: C.panel, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 12, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  title: { fontFamily: F.bold, fontSize: 11, color: C.cyan, letterSpacing: 0.3 },
  anglePill: { backgroundColor: C.cyanBg, borderWidth: 1, borderColor: C.cyanBdr, borderRadius: R.md, paddingHorizontal: 10, paddingVertical: 3 },
  angleVal: { fontFamily: F.bold, fontSize: 14, color: C.cyan, letterSpacing: -0.5 },
  trackBg: { height: 3, backgroundColor: C.ghost, borderRadius: 2, overflow: 'hidden' },
  trackFill: { height: 3, backgroundColor: C.cyan, opacity: 0.5, borderRadius: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  stepBtn: { width: 48, height: 64, backgroundColor: C.raised, borderWidth: 1, borderColor: C.borderHi, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', gap: 3 },
  stepLabel: { fontFamily: F.mono, fontSize: 8, color: C.dim },
  pad: { flex: 1, height: PAD_SIZE, borderRadius: PAD_SIZE / 2, backgroundColor: C.raised, borderWidth: 2, borderColor: C.borderHi, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0, shadowRadius: 12, elevation: 0},
  trackLine: { position: 'absolute', width: '72%', height: 1.5, backgroundColor: C.border, borderRadius: 1 },
  ringOuter: { position: 'absolute', width: '66%', height: '66%', borderRadius: 999, borderWidth: 1, borderColor: C.ghost },
  ringInner: { position: 'absolute', width: '33%', height: '33%', borderRadius: 999, borderWidth: 1, borderColor: C.ghost },
  handle: { width: HANDLE_R * 2, height: HANDLE_R * 2, borderRadius: HANDLE_R, backgroundColor: C.cyan, borderWidth: 2.5, borderColor: C.cyanBdr, shadowColor: C.cyan, shadowOpacity: 0, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 0},
  centerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.raised, borderWidth: 1, borderColor: C.border, borderRadius: R.md, paddingVertical: 8 },
  centerLabel: { fontFamily: F.bold, fontSize: 11, color: C.dim, letterSpacing: 0.3 },
});
