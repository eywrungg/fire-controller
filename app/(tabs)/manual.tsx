// app/(tabs)/manual.tsx
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { api } from '../../api/client';
import { ControllerHeader } from '../../components/ControllerHeader';
import { AlertBanner } from '../../components/AlertBanner';
import { EnvReadout } from '../../components/EnvReadout';
import { IpSettingsModal } from '../../components/IpSettingsModal';
import { StatusMatrix } from '../../components/StatusMatrix';
import { F, R } from '../../constants/theme';
import { useFireLog } from '../../context/FireLogContext';
import { useTheme } from '../../context/ThemeContext';
import { useFireStatus } from '../../hooks/useFireStatus';

const THROTTLE  = 80;
const PAD_SIZE  = 112;
const HANDLE_R  = 24;
const MAX_DRAG  = PAD_SIZE / 2 - HANDLE_R - 6;
const MIN_ANGLE = 30;
const MAX_ANGLE = 150;
const FIRE_R    = 48;

function fmtDateTime(ts: number) {
  const d = new Date(ts);
  return {
    date: d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }),
    time: d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
  };
}

function fmtDuration(ms: number) {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${s % 60}s`;
}

export default function ManualScreen() {
  const { C, mode } = useTheme();
  const { status, online, refresh } = useFireStatus(2000);
  const [showIpModal, setShowIpModal] = useState(false);
  useFocusEffect(useCallback(() => { api.modeManual(); }, []));

  // ── Optimistic estop ──────────────────────────────────────
  const [localEstop, setLocalEstop] = useState(status.estop);
  const pendingEstop = useRef(false);
  useEffect(() => {
    if (!pendingEstop.current) setLocalEstop(status.estop);
  }, [status.estop]);

  // ── Shared fire event log from context ───────────────────
  const { log, showLog, setShowLog, clearLog } = useFireLog();

  // ── Servo / pump state ───────────────────────────────────
  const [angle, setAngle]           = useState(90);
  const [pumping, setPumping]       = useState(false);
  const [timerDuration, setTimerDuration]   = useState(0);
  const [timerRemaining, setTimerRemaining] = useState(0);
  const [timerRunning, setTimerRunning]     = useState(false);
  const angleRef   = useRef(90);
  const pumpingRef = useRef(false);
  const throttleT  = useRef(0);
  const timerRef   = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Timer — single interval, ref-based to avoid stale closure ──
  // Effect only depends on timerRunning so the interval is created
  // once when timer starts and destroyed when it stops or expires.
  const timerRemainingRef = useRef(0);

  useEffect(() => {
    if (!timerRunning) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    // Create interval once — decrement via ref so no stale value
    timerRef.current = setInterval(() => {
      timerRemainingRef.current -= 1;
      setTimerRemaining(timerRemainingRef.current);

      if (timerRemainingRef.current <= 0) {
        clearInterval(timerRef.current!);
        timerRef.current = null;
        if (pumpingRef.current) {
          pumpingRef.current = false;
          setPumping(false);
          api.pumpOff();
        }
        setTimerRunning(false);
        setTimerDuration(0);
        setTimerRemaining(0);
        timerRemainingRef.current = 0;
      }
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [timerRunning]); // only re-runs when timer starts or stops

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    timerRemainingRef.current = 0;
    setTimerRunning(false);
    setTimerRemaining(0);
    setTimerDuration(0);
    if (pumpingRef.current) {
      pumpingRef.current = false;
      setPumping(false);
      api.pumpOff();
    }
  }, []);

  // ── Animated values ──────────────────────────────────────
  const handleX       = useRef(new Animated.Value(0)).current;
  const handleXOffset = useRef(0);
  const pumpScale     = useRef(new Animated.Value(1)).current;
  const pumpLoop      = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    pumpLoop.current?.stop();
    if (pumping) {
      pumpLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pumpScale, { toValue: 1.08, duration: 300, useNativeDriver: true }),
          Animated.timing(pumpScale, { toValue: 1,    duration: 300, useNativeDriver: true }),
        ])
      );
      pumpLoop.current.start();
    } else {
      Animated.spring(pumpScale, { toValue: 1, useNativeDriver: true, speed: 40 }).start();
    }
    return () => pumpLoop.current?.stop();
  }, [pumping, pumpScale]);

  // ── PH clock ─────────────────────────────────────────────
  const [clock, setClock] = useState('');
  useEffect(() => {
    const tick = () => setClock(
      new Date().toLocaleTimeString('en-PH', {
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hour12: true, timeZone: 'Asia/Manila',
      })
    );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // ── Layout refs ──────────────────────────────────────────
  const padLayout  = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const fireLayout = useRef<{ x: number; y: number; w: number; h: number } | null>(null);

  // ── Touch tracking ───────────────────────────────────────
  const joystickTouchId = useRef<number | null>(null);
  const fireTouchId     = useRef<number | null>(null);
  const joystickOriginX = useRef(0);

  const offsetToAngle = (offset: number) =>
    Math.round(MIN_ANGLE + ((offset + MAX_DRAG) / (MAX_DRAG * 2)) * (MAX_ANGLE - MIN_ANGLE));

  const processAllTouches = (touches: any[]) => {
    for (const t of touches) {
      const { identifier, pageX, pageY } = t;

      const pad = padLayout.current;
      if (pad) {
        const inPad =
          pageX >= pad.x && pageX <= pad.x + pad.w &&
          pageY >= pad.y && pageY <= pad.y + pad.h;
        if (inPad && joystickTouchId.current === null) {
          joystickTouchId.current = identifier;
          joystickOriginX.current = pageX - handleXOffset.current;
        }
        if (identifier === joystickTouchId.current) {
          const rawOffset = pageX - joystickOriginX.current;
          const dx = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, rawOffset));
          handleX.setValue(dx);
          const newAngle = offsetToAngle(dx);
          angleRef.current = newAngle;
          setAngle(newAngle);
          const now = Date.now();
          if (now - throttleT.current > THROTTLE) {
            throttleT.current = now;
            api.servo2(newAngle);
          }
        }
      }

      const fire = fireLayout.current;
      if (fire) {
        const cx = fire.x + fire.w / 2;
        const cy = fire.y + fire.h / 2;
        const inFire = Math.hypot(pageX - cx, pageY - cy) <= FIRE_R + 10;
        if (inFire && fireTouchId.current === null) {
          fireTouchId.current = identifier;
          // Only start hold-to-fire if not already pumping AND timer not running
          if (!pumpingRef.current && !timerRunning) {
            pumpingRef.current = true;
            setPumping(true);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            api.pumpOn();
          }
        }
      }
    }
  };

  const releaseTouches = (touches: any[]) => {
    for (const { identifier } of touches) {
      if (identifier === joystickTouchId.current) {
        joystickTouchId.current = null;
        handleX.stopAnimation((val) => {
          handleXOffset.current = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, val));
        });
      }
      if (identifier === fireTouchId.current) {
        fireTouchId.current = null;
        // Only stop pump if timer is not running (don't interrupt timer mode)
        if (!timerRunning) {
          pumpingRef.current = false;
          setPumping(false);
          api.pumpOff();
        }
      }
    }
  };

  // ── Master PanResponder ──────────────────────────────────
  const masterPR = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder:        () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder:         () => true,
      onMoveShouldSetPanResponderCapture:  () => true,
      onPanResponderGrant:     (e) => processAllTouches(Array.from(e.nativeEvent.touches)),
      onPanResponderMove:      (e) => processAllTouches(Array.from(e.nativeEvent.touches)),
      onPanResponderRelease:   (e) => releaseTouches(Array.from(e.nativeEvent.changedTouches)),
      onPanResponderTerminate: (e) => releaseTouches(Array.from(e.nativeEvent.changedTouches)),
    })
  ).current;

  // ── E-Stop ───────────────────────────────────────────────
  const handleEstop = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    const next = !localEstop;
    setLocalEstop(next);
    pendingEstop.current = true;
    if (localEstop) api.estopClear(); else api.estop();
    setTimeout(() => { pendingEstop.current = false; refresh(); }, 600);
  }, [localEstop, refresh]);

  const fillPct = ((angle - MIN_ANGLE) / (MAX_ANGLE - MIN_ANGLE)) * 100;

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.bg }]}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={C.bg} />

      {/* ── Header — same as auto.tsx ────────────────────── */}
      <ControllerHeader clock={clock} online={online} logCount={log.length} logOpen={showLog}
        onSettings={() => setShowIpModal(true)} onToggleLog={() => setShowLog(!showLog)} />

      <AlertBanner fire={status.fire} estop={localEstop} online={online} />
      <StatusMatrix fire={status.fire} pump={timerRunning || pumping} mode="manual" online={online} />
      <EnvReadout online={online} temp={status.temp} humi={status.humi} tAlarm={status.tAlarm} fire={status.fire} gas={status.gas} gasLabel={status.gasLabel} mq2={status.mq2} mq2Alarm={status.mq2Alarm} />

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!pumping}
      >
        {/* ── E-Stop + Silence row ─────────────────────────── */}
        <View style={s.topRow}>
          <View
            style={[s.estopBtn,
              { backgroundColor: C.redBg, borderColor: C.redBdr },
              localEstop && { backgroundColor: C.amberBg, borderColor: C.amberBdr },
            ]}
            {...PanResponder.create({
              onStartShouldSetPanResponder: () => true,
              onPanResponderRelease: handleEstop,
            }).panHandlers}
          >
            <Ionicons name="stop-circle" size={20} color={localEstop ? C.amber : C.red} />
            <Text style={[s.estopLabel, { color: localEstop ? C.amber : C.red }]}>
              {localEstop ? 'Tap to resume' : 'Emergency Stop'}
            </Text>
          </View>

          <View
            style={[s.silenceBtn, { backgroundColor: C.amberBg, borderColor: C.amberBdr }]}
            {...PanResponder.create({
              onStartShouldSetPanResponder: () => true,
              onPanResponderRelease: () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                api.buzzerOff();
              },
            }).panHandlers}
          >
            <Ionicons name="volume-mute" size={20} color={C.amber} />
            <Text style={[s.silenceLabel, { color: C.amber }]}>Silence</Text>
          </View>
        </View>

        {/* ── Hose Direction + 3-col control row ────────────── */}
        <View style={s.hoselBlock}>

          {/* Full-width header */}
          <View style={s.hoseHeader}>
            <View style={s.joyTitleRow}>
              <Ionicons name="water-outline" size={12} color={C.cyan} />
              <Text style={[s.joyTitle, { color: C.cyan }]}>Hose Direction</Text>
            </View>
            <View style={[s.anglePill, { backgroundColor: C.cyanBg, borderColor: C.cyanBdr }]}>
              <Text style={[s.angleVal, { color: C.cyan }]}>{angle}°</Text>
            </View>
          </View>

          {/* Full-width progress bar */}
          <View style={[s.trackBg, { backgroundColor: C.border }]}>
            <View style={[s.trackFill, { width: `${fillPct}%` as any, backgroundColor: C.cyan }]} />
          </View>

          {/* 3-column row */}
          <View style={s.threeColRow}>

            {/* Col 1 — Joystick (inside masterPR) */}
            <View style={s.col} {...masterPR.panHandlers}>
              <View
                style={[s.pad, { backgroundColor: C.raised, borderColor: C.borderHi }]}
                onLayout={(e) => {
                  e.target.measure((_x, _y, w, h, px, py) => {
                    padLayout.current = { x: px, y: py, w, h };
                  });
                }}
              >
                <View style={[s.padCenterDot, { backgroundColor: C.border }]} />
                <Animated.View style={[s.handle, {
                  backgroundColor: C.cyan,
                  borderColor: C.cyanBdr,
                  shadowColor: C.cyan,
                  transform: [{ translateX: handleX }],
                }]} />
              </View>
            </View>

            {/* Col 2 — Timer (NO masterPR — Pressable works freely) */}
            <View style={s.col}>
              <View style={[s.pumpRemote, { backgroundColor: C.surface, borderColor: C.border }]}>
                <Pressable
                  style={[s.remoteBtn, { backgroundColor: C.panel }]}
                  onPress={() => {
                    if (!timerRunning && !localEstop) {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setTimerDuration(prev => Math.min(60, prev + 10));
                    }
                  }}
                  disabled={timerRunning || localEstop}
                >
                  <Ionicons name="add" size={20} color={!timerRunning && !localEstop ? C.cyan : C.dim} />
                </Pressable>

                <View style={s.remoteCenter}>
                  <Pressable
                    style={[s.timerBtn, {
                      backgroundColor: timerRunning ? C.red : timerDuration > 0 ? C.amber : C.dim,
                    }]}
                    onPress={() => {
                      if (timerRunning) {
                        stopTimer();
                      } else if (timerDuration > 0) {
                        timerRemainingRef.current = timerDuration;
                        setTimerRemaining(timerDuration);
                        if (!pumpingRef.current) {
                          pumpingRef.current = true;
                          setPumping(true);
                          api.pumpOn();
                        }
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                        setTimerRunning(true);
                      }
                    }}
                    disabled={localEstop || timerDuration === 0}
                  >
                    <Text style={[s.timerBtnText, { color: C.onAccent }]}>
                      {timerRunning ? 'STOP' : timerDuration > 0 ? 'START' : '00'}
                    </Text>
                  </Pressable>

                  <Text style={[s.remoteLevelLabel, { color: C.dim }]}>
                    {timerRunning ? `${timerRemaining}s` : timerDuration > 0 ? `${timerDuration}s` : 'Set time'}
                  </Text>

                  <View style={[s.powerBarBg, { backgroundColor: C.ghost }]}>
                    <View style={[s.powerBarFill, {
                      width: timerDuration > 0 && timerRemaining > 0
                        ? `${(timerRemaining / timerDuration) * 100}%` as any
                        : timerDuration > 0 ? '100%' : '0%',
                      backgroundColor: timerRunning ? C.red : C.cyan,
                    }]} />
                  </View>
                </View>

                <Pressable
                  style={[s.remoteBtn, { backgroundColor: C.panel }]}
                  onPress={() => {
                    if (!timerRunning && !localEstop) {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setTimerDuration(prev => Math.max(0, prev - 10));
                    }
                  }}
                  disabled={timerRunning || localEstop}
                >
                  <Ionicons name="remove" size={20} color={!timerRunning && !localEstop ? C.cyan : C.dim} />
                </Pressable>
              </View>
            </View>

            {/* Col 3 — Pump hold button (inside its own masterPR zone) */}
            <View style={s.col} {...masterPR.panHandlers}>
              <Text style={[s.firePaneLabel, { color: C.dim }]}>PUMP</Text>
              <Animated.View
                style={[s.fireBtn,
                  { backgroundColor: C.raised, borderColor: C.cyanBdr, shadowColor: C.cyan },
                  pumping && { backgroundColor: C.redBg, borderColor: C.red, shadowColor: C.red, shadowOpacity: 0, shadowRadius: 22, elevation: 0},
                  timerRunning && { backgroundColor: C.amberBg, borderColor: C.amber, shadowColor: C.amber, shadowOpacity: 0, shadowRadius: 15 },
                  { transform: [{ scale: pumpScale }] },
                ]}
                onLayout={(e) => {
                  e.target.measure((_x, _y, w, h, px, py) => {
                    fireLayout.current = { x: px, y: py, w, h };
                  });
                }}
              >
                <Ionicons name={timerRunning ? 'timer' : 'water'} size={28} color={timerRunning ? C.amber : (pumping ? C.red : C.cyan)} />
                <Text style={[s.fireLabel, { color: timerRunning ? C.amber : (pumping ? C.red : C.cyan) }]}>
                  {timerRunning ? 'Timer' : (pumping ? 'Firing' : 'Hold')}
                </Text>
              </Animated.View>
              <Text style={[s.fireHint, { color: C.dim }]}>
                {timerRunning ? 'Timer running' : (pumping ? 'Release to stop' : 'Press & hold')}
              </Text>
            </View>

          </View>
        </View>

        {/* Step controls */}
        <View style={s.stepControlsBottom}>
          <View
            style={[s.stepBtnBottom, { backgroundColor: C.raised, borderColor: C.borderHi }]}
            {...PanResponder.create({
              onStartShouldSetPanResponder: () => true,
              onPanResponderRelease: () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                const n = Math.max(MIN_ANGLE, angle - 5);
                const dx = Math.max(-MAX_DRAG, Math.min(MAX_DRAG,
                  ((n - MIN_ANGLE) / (MAX_ANGLE - MIN_ANGLE)) * MAX_DRAG * 2 - MAX_DRAG
                ));
                handleX.setValue(dx);
                handleXOffset.current = dx;
                setAngle(n); angleRef.current = n; api.servo2(n);
              },
            }).panHandlers}
          >
            <Ionicons name="chevron-back" size={20} color={C.cyan} />
            <Text style={[s.stepLabelBottom, { color: C.dim }]}>−5°</Text>
          </View>

          <View
            style={[s.centerBtnBottom, { backgroundColor: C.raised, borderColor: C.cyan }]}
            {...PanResponder.create({
              onStartShouldSetPanResponder: () => true,
              onPanResponderRelease: () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                handleX.setValue(0);
                handleXOffset.current = 0;
                setAngle(90); angleRef.current = 90; api.servo2(90);
              },
            }).panHandlers}
          >
            <Text style={[s.centerLabelBottom, { color: C.cyan }]}>●</Text>
          </View>

          <View
            style={[s.stepBtnBottom, { backgroundColor: C.raised, borderColor: C.borderHi }]}
            {...PanResponder.create({
              onStartShouldSetPanResponder: () => true,
              onPanResponderRelease: () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                const n = Math.min(MAX_ANGLE, angle + 5);
                const dx = Math.max(-MAX_DRAG, Math.min(MAX_DRAG,
                  ((n - MIN_ANGLE) / (MAX_ANGLE - MIN_ANGLE)) * MAX_DRAG * 2 - MAX_DRAG
                ));
                handleX.setValue(dx);
                handleXOffset.current = dx;
                setAngle(n); angleRef.current = n; api.servo2(n);
              },
            }).panHandlers}
          >
            <Ionicons name="chevron-forward" size={20} color={C.cyan} />
            <Text style={[s.stepLabelBottom, { color: C.dim }]}>+5°</Text>
          </View>
        </View>

        {/* Fire event log */}
        {showLog && (
          <View style={[s.logCard, { backgroundColor: C.panel, borderColor: C.border }]}>
            <View style={[s.logHeader, { backgroundColor: C.surface, borderColor: C.border }]}>
              <View style={s.logTitleRow}>
                <Ionicons name="flame" size={15} color={C.red} />
                <Text style={[s.logTitle, { color: C.amber }]}>Fire Event Log</Text>
                {log.length > 0 && (
                  <View style={[s.logCountBadge, { backgroundColor: C.redBg, borderColor: C.redBdr }]}>
                    <Text style={[s.logCountTxt, { color: C.red }]}>{log.length}</Text>
                  </View>
                )}
              </View>
              {log.length > 0 && (
                <Pressable onPress={clearLog} style={s.clearBtn}>
                  <Ionicons name="trash-outline" size={13} color={C.dim} />
                  <Text style={[s.clearTxt, { color: C.dim }]}>Clear</Text>
                </Pressable>
              )}
            </View>

            {log.length === 0 ? (
              <View style={s.emptyLog}>
                <Ionicons name="shield-checkmark-outline" size={36} color={C.dim} />
                <Text style={[s.emptyTxt, { color: C.dim }]}>No fire events recorded</Text>
                <Text style={[s.emptySubTxt, { color: C.dim }]}>Events log automatically when fire is detected</Text>
              </View>
            ) : (
              <View>
                {log.map((ev, i) => {
                  const det = fmtDateTime(ev.detectedAt);
                  const isActive = ev.clearedAt === null;
                  const duration = ev.clearedAt ? fmtDuration(ev.clearedAt - ev.detectedAt) : null;
                  return (
                    <View key={ev.id} style={[s.logRow, i < log.length - 1 && { borderBottomWidth: 1, borderColor: C.border }]}>
                      <View style={s.logIconCol}>
                        <View style={[s.logFlameCircle,
                          isActive
                            ? { backgroundColor: C.redBg, borderColor: C.redBdr }
                            : { backgroundColor: C.amberBg, borderColor: C.amberBdr }
                        ]}>
                          <Ionicons name="flame" size={13} color={isActive ? C.red : C.amber} />
                        </View>
                        <Text style={[s.logIdxTxt, { color: C.dim }]}>#{log.length - i}</Text>
                      </View>
                      <View style={s.logBody}>
                        <View style={s.logTimeRow}>
                          <Ionicons name="time-outline" size={11} color={C.amber} />
                          <Text style={[s.logTime, { color: C.amber }]}>{det.time}</Text>
                          <Text style={[s.logDate, { color: C.dim }]}>{det.date}</Text>
                        </View>
                        <View style={s.logChips}>
                          {isActive ? (
                            <View style={[s.activeBadge, { backgroundColor: C.redBg, borderColor: C.redBdr }]}>
                              <View style={[s.activeDot, { backgroundColor: C.red }]} />
                              <Text style={[s.activeTxt, { color: C.red }]}>Active now</Text>
                            </View>
                          ) : (
                            <View style={[s.logChip, { backgroundColor: C.raised }]}>
                              <Ionicons name="hourglass-outline" size={9} color={C.dim} />
                              <Text style={[s.logChipTxt, { color: C.dim }]}>{duration}</Text>
                            </View>
                          )}
                          {ev.angle != null && (
                            <View style={[s.logChip, { backgroundColor: C.raised }]}>
                              <Ionicons name="scan-outline" size={9} color={C.dim} />
                              <Text style={[s.logChipTxt, { color: C.dim }]}>{ev.angle}°</Text>
                            </View>
                          )}
                          {ev.temp !== null && (
                            <View style={[s.logChip, { backgroundColor: C.raised }]}>
                              <Ionicons name="thermometer-outline" size={9} color={C.dim} />
                              <Text style={[s.logChipTxt, { color: C.dim }]}>{ev.temp}°C</Text>
                            </View>
                          )}
                          {ev.humi !== null && (
                            <View style={[s.logChip, { backgroundColor: C.raised }]}>
                              <Ionicons name="water-outline" size={9} color={C.dim} />
                              <Text style={[s.logChipTxt, { color: C.dim }]}>{ev.humi}%</Text>
                            </View>
                          )}
                        </View>
                        {ev.clearedAt && (
                          <View style={s.logClearedRow}>
                            <Ionicons name="checkmark-circle-outline" size={10} color={C.green} />
                            <Text style={[s.logClearedTxt, { color: C.green }]}>
                              Cleared at {fmtDateTime(ev.clearedAt).time}
                            </Text>
                          </View>
                        )}
                      </View>
                      <View style={[s.statusPill,
                        isActive
                          ? { backgroundColor: C.redBg,   borderColor: C.redBdr }
                          : { backgroundColor: C.greenBg, borderColor: C.greenBdr }
                      ]}>
                        <Text style={[s.statusPillTxt, { color: isActive ? C.red : C.green }]}>
                          {isActive ? 'ACTIVE' : 'CLEARED'}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        <View style={{ height: 28 }} />
      </ScrollView>
      <IpSettingsModal visible={showIpModal} onClose={() => setShowIpModal(false)} />
    </SafeAreaView>
  );
}


const s = StyleSheet.create({
  safe: { flex: 1 },

  // ── Header — exact same styles as auto.tsx ───────────────
  scroll: { flex: 1 },
  scrollContent: { padding: 12, gap: 12 },

  topRow: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
  estopBtn: {
    flex: 3, flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1.5, borderRadius: R.lg, paddingHorizontal: 14, paddingVertical: 14,
  },
  estopLabel: { fontFamily: F.bold, fontSize: 13, letterSpacing: 0.2, flexShrink: 1 },
  silenceBtn: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4,
    borderWidth: 1.5, borderRadius: R.lg, paddingVertical: 14,
  },
  silenceLabel: { fontFamily: F.bold, fontSize: 10, letterSpacing: 0.3 },

  // ── Hose block: full-width header + 3-col row ─────────────
  hoselBlock: {
    gap: 10,
  },
  hoseHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
  },
  joyTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  joyTitle: { fontFamily: F.bold, fontSize: 11, letterSpacing: 0.3 },
  anglePill: { borderWidth: 1, borderRadius: R.md, paddingHorizontal: 10, paddingVertical: 3 },
  angleVal: { fontFamily: F.bold, fontSize: 14, letterSpacing: -0.5 },

  // Full-width progress bar
  trackBg: { height: 4, borderRadius: 2, overflow: 'hidden' },
  trackFill: { height: 4, opacity: 0.5, borderRadius: 2 },

  // 3-column equal-width row
  threeColRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: PAD_SIZE + 20,
  },
  col: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  // Joystick pad
  pad: {
    width: PAD_SIZE, height: PAD_SIZE,
    borderRadius: PAD_SIZE / 2, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0,
    shadowRadius: 8,
    elevation: 0,
  },
  padCenterDot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, opacity: 0.5 },
  handle: {
    width: HANDLE_R * 2, height: HANDLE_R * 2, borderRadius: HANDLE_R,
    borderWidth: 2.5,
    shadowOpacity: 0, shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 }, elevation: 0,
  },

  // Pump col
  firePaneLabel: { fontFamily: F.mono, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase' },
  fireBtn: {
    width: FIRE_R * 2, height: FIRE_R * 2, borderRadius: FIRE_R,
    borderWidth: 2.5, alignItems: 'center', justifyContent: 'center', gap: 4,
    shadowOpacity: 0, shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 }, elevation: 0,
  },
  fireLabel: { fontFamily: F.bold, fontSize: 11, letterSpacing: 0.3 },
  fireHint: { fontFamily: F.mono, fontSize: 11, textAlign: 'center', lineHeight: 16 },

  // Timer overlay — centered col, outside masterPR
  timerOverlay: {
    position: 'absolute',
    top: 54,
    left: 0, right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  timerOverlayInner: {
    width: '33.33%',
    alignItems: 'center',
  },

  // Step controls
  stepControlsBottom: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginTop: 8, marginBottom: 8 },
  stepBtnBottom: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1, borderRadius: R.md, paddingVertical: 14 },
  stepLabelBottom: { fontFamily: F.mono, fontSize: 12, fontWeight: '600' },
  centerBtnBottom: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderRadius: R.md, paddingVertical: 14 },
  centerLabelBottom: { fontFamily: F.bold, fontSize: 16 },

  // Timer remote pill
  pumpRemoteRow: { marginTop: 8, marginBottom: 0 },
  pumpRemote: {
    width: 70, height: 190, borderRadius: R.md,
    borderWidth: 1,
    alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 10,
    shadowColor: 'rgba(0,0,0,0.55)',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0, shadowRadius: 10, elevation: 0,
  },
  remoteBtn: {
    width: 44, height: 44, borderRadius: R.sm,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: 'rgba(0,0,0,0.55)',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0, shadowRadius: 4, elevation: 0,
  },
  remoteUp: {},
  remoteDown: {},
  remoteCenter: { alignItems: 'center', gap: 4 },
  remoteLevelLabel: { fontFamily: F.mono, fontSize: 10, textAlign: 'center' },
  powerBarBg: { width: 40, height: 6, borderRadius: 3, overflow: 'hidden' },
  powerBarFill: { height: '100%', borderRadius: 3 },
  timerBtn: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: 'rgba(0,0,0,0.3)',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0, shadowRadius: 4, elevation: 0,
  },
  timerBtnText: { fontFamily: F.bold, fontSize: 11, color: '#fff' },

  logCard: { borderWidth: 1, borderRadius: R.lg, overflow: 'hidden' },
  logHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1 },
  logTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  logTitle: { fontFamily: F.bold, fontSize: 13, letterSpacing: 0.3 },
  logCountBadge: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  logCountTxt: { fontFamily: F.bold, fontSize: 10 },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  clearTxt: { fontFamily: F.mono, fontSize: 10 },
  emptyLog: { alignItems: 'center', paddingVertical: 36, gap: 8 },
  emptyTxt: { fontFamily: F.bold, fontSize: 13 },
  emptySubTxt: { fontFamily: F.mono, fontSize: 10, textAlign: 'center', paddingHorizontal: 24 },
  logRow: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 14, paddingVertical: 14, gap: 12 },
  logIconCol: { alignItems: 'center', gap: 4, paddingTop: 2 },
  logFlameCircle: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  logIdxTxt: { fontFamily: F.mono, fontSize: 8 },
  logBody: { flex: 1, gap: 5 },
  logTimeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  logTime: { fontFamily: F.bold, fontSize: 14, letterSpacing: 0.2 },
  logDate: { fontFamily: F.mono, fontSize: 10 },
  logChips: { flexDirection: 'row', gap: 5, flexWrap: 'wrap' },
  logChip: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 3 },
  logChipTxt: { fontFamily: F.mono, fontSize: 9 },
  activeBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 3 },
  activeDot: { width: 6, height: 6, borderRadius: 3 },
  activeTxt: { fontFamily: F.bold, fontSize: 9 },
  logClearedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  logClearedTxt: { fontFamily: F.mono, fontSize: 9 },
  statusPill: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 4, alignSelf: 'flex-start', marginTop: 2 },
  statusPillTxt: { fontFamily: F.bold, fontSize: 8, letterSpacing: 0.5 },
});
