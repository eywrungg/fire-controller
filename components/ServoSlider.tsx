// components/ServoSlider.tsx
// FIXED: No @react-native-community/slider — custom PanResponder slider
// Looks better than the stock slider anyway: amber track, chunky thumb

import React, { useRef } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { C, F } from '../constants/theme';

type Props = {
  value: number;                  // current angle 30–150
  onChange: (v: number) => void;  // called while dragging
  onRelease: (v: number) => void; // called on finger lift
};

const MIN = 30, MAX = 150, RANGE = MAX - MIN;

export function ServoSlider({ value, onChange, onRelease }: Props) {
  const trackWidth = useRef(0);
  const thumbScale = useRef(new Animated.Value(1)).current;

  // Convert angle → 0..1 fraction
  const fraction = (value - MIN) / RANGE;

  const angleFromX = (x: number) => {
    if (trackWidth.current === 0) return value;
    const frac = Math.max(0, Math.min(1, x / trackWidth.current));
    return Math.round(MIN + frac * RANGE);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder:  () => true,
      onPanResponderGrant: (e) => {
        Animated.spring(thumbScale, { toValue: 1.3, useNativeDriver: true, speed: 40 }).start();
        onChange(angleFromX(e.nativeEvent.locationX));
      },
      onPanResponderMove: (e) => {
        onChange(angleFromX(e.nativeEvent.locationX));
      },
      onPanResponderRelease: (e) => {
        Animated.spring(thumbScale, { toValue: 1, useNativeDriver: true, speed: 30 }).start();
        onRelease(angleFromX(e.nativeEvent.locationX));
      },
      onPanResponderTerminate: () => {
        Animated.spring(thumbScale, { toValue: 1, useNativeDriver: true }).start();
      },
    })
  ).current;

  const onLayout = (e: LayoutChangeEvent) => {
    trackWidth.current = e.nativeEvent.layout.width;
  };

  const pct = Math.round(fraction * 100);
  const thumbLeft = `${pct}%` as any;

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.title}>📡 Sensor position</Text>
          <Text style={s.sub}>Drag to pan the sensor left or right</Text>
        </View>
        <View style={s.valueBox}>
          <Text style={s.valueBig}>{value}</Text>
          <Text style={s.valueDeg}>deg</Text>
        </View>
      </View>

      {/* Touch track */}
      <View
        style={s.trackWrap}
        onLayout={onLayout}
        {...panResponder.panHandlers}
      >
        {/* Background track */}
        <View style={s.trackBg} />
        {/* Filled portion */}
        <View style={[s.trackFill, { width: thumbLeft }]} />
        {/* Thumb */}
        <Animated.View
          style={[
            s.thumb,
            {
              left: thumbLeft,
              transform: [
                { translateX: -16 },
                { scale: thumbScale },
              ],
            },
          ]}
        >
          {/* Inner dot */}
          <View style={s.thumbDot} />
        </Animated.View>
      </View>

      {/* Range labels */}
      <View style={s.footer}>
        <Text style={s.rangeLabel}>← Left</Text>
        <Text style={s.rangeCenter}>Center  90°</Text>
        <Text style={s.rangeLabel}>Right →</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    padding: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontFamily: F.bold,
    fontWeight: '700',
    fontSize: 9,
    color: C.amber,
    letterSpacing: 1.5,
  },
  sub: {
    fontFamily: F.mono,
    fontSize: 7,
    color: C.dim,
    letterSpacing: 1,
    marginTop: 3,
  },
  valueBox: {
    backgroundColor: C.raised,
    borderWidth: 1,
    borderColor: C.amberBdr,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 72,
  },
  valueBig: {
    fontFamily: F.bold,
    fontWeight: '700',
    fontSize: 26,
    color: C.amber,
    letterSpacing: -1,
    lineHeight: 28,
  },
  valueDeg: {
    fontFamily: F.mono,
    fontSize: 6,
    color: C.amberDim,
    letterSpacing: 2,
    marginTop: 1,
  },

  // Track
  trackWrap: {
    height: 44,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: C.ghost,
    borderRadius: 2,
  },
  trackFill: {
    position: 'absolute',
    left: 0,
    height: 4,
    backgroundColor: C.amber,
    borderRadius: 2,
  },
  thumb: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.raised,
    borderWidth: 2.5,
    borderColor: C.amber,
    alignItems: 'center',
    justifyContent: 'center',
    // Glow
    shadowColor: C.amber,
    shadowOpacity: 0,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
    top: '50%',
    marginTop: -16,
  },
  thumbDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.amber,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  rangeLabel: {
    fontFamily: F.mono,
    fontSize: 7,
    color: C.dim,
    letterSpacing: 0.5,
    width: 32,
  },
  rangeCenter: {
    fontFamily: F.mono,
    fontSize: 7,
    color: C.dim,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
});
