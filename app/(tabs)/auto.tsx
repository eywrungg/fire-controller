// app/(tabs)/auto.tsx
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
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
import { RadarGauge } from '../../components/RadarGauge';
import { StatusMatrix } from '../../components/StatusMatrix';
import { F, R } from '../../constants/theme';
import { useFireLog } from '../../context/FireLogContext';
import { useTheme } from '../../context/ThemeContext';
import { useFireStatus } from '../../hooks/useFireStatus';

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

export default function AutoScreen() {
  const { C, mode } = useTheme();
  const { status, online, refresh } = useFireStatus(2000);
  const [showIpModal, setShowIpModal] = useState(false);
  useFocusEffect(useCallback(() => { api.modeAuto(); }, []));

  const [localEstop, setLocalEstop] = useState(status.estop);
  const pendingEstop = useRef(false);
  useEffect(() => {
    if (!pendingEstop.current) setLocalEstop(status.estop);
  }, [status.estop]);

  // ── Shared fire event log from context ────────────────────────
  const { log, showLog, setShowLog, clearLog } = useFireLog();

  // ── Gauge pulse ───────────────────────────────────────────
  const handleEstop = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    const next = !localEstop;
    setLocalEstop(next);
    pendingEstop.current = true;
    if (localEstop) api.estopClear(); else api.estop();
    setTimeout(() => { pendingEstop.current = false; refresh(); }, 600);
  }, [localEstop, refresh]);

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

  return (
    <SafeAreaView style={[s.root, { backgroundColor: C.bg }]}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={C.bg} />

      {/* Header */}
      <ControllerHeader clock={clock} online={online} logCount={log.length} logOpen={showLog}
        onSettings={() => setShowIpModal(true)} onToggleLog={() => setShowLog(!showLog)} />

      <AlertBanner fire={status.fire} estop={localEstop} online={online} />
      <StatusMatrix fire={status.fire} pump={status.pump} mode="auto" online={online} />
      <EnvReadout online={online} temp={status.temp} humi={status.humi} tAlarm={status.tAlarm} fire={status.fire} gas={status.gas} gasLabel={status.gasLabel} mq2={status.mq2} mq2Alarm={status.mq2Alarm} />

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Radar card */}
        <Animated.View style={[
          s.gaugeCard,
          { backgroundColor: C.panel, borderColor: C.border }
        ]}>
          <View style={[s.gaugeCardShadow, { shadowColor: C.shadowDark }]} />
          <View style={[s.gaugeCardInner, { shadowColor: C.shadowLight }]} />
          <View style={s.gaugeCardContent}>
            <RadarGauge angle={status.s1} locked={status.locked} online={online} />
            <View style={[s.statsRow, { borderColor: C.border }]}>
              {[
                { icon: 'scan-outline',  label: 'Sensor', val: online ? `${status.s1}°` : '\u2014',  color: C.amber },
                { icon: 'water-outline', label: 'Hose',   val: online ? `${status.s2}°` : '\u2014',  color: C.cyan  },
                { icon: 'locate',        label: 'Lock',   val: status.locked ? `${status.lock}°` : '—', color: status.locked ? C.red : C.dim },
              ].map(item => (
                <View key={item.label} style={[s.statCell, { borderColor: C.border }]}>
                  <Ionicons name={item.icon as any} size={12} color={item.color} />
                  <Text style={[s.statLabel, { color: C.dim }]}>{item.label}</Text>
                  <Text style={[s.statVal, { color: item.color }]}>{item.val}</Text>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>

        {/* Control row */}
        <View style={s.controlRow}>
          <Pressable
            style={[s.ctrlBtn,
              localEstop
                ? { backgroundColor: C.amberBg }
                : { backgroundColor: C.redBg },
            ]}
            onPress={handleEstop}
          >
            <View style={[s.ctrlBtnShadow, { shadowColor: C.shadowDark }]} />
            <View style={[s.ctrlBtnInner, { shadowColor: C.shadowLight }]} />
            <View style={s.ctrlBtnContent}>
              <Ionicons name="stop-circle" size={18} color={localEstop ? C.amber : C.red} />
              <Text style={[s.ctrlLabel, { color: localEstop ? C.amber : C.red }]}>
                {localEstop ? 'Resume' : 'Emergency stop'}
              </Text>
            </View>
          </Pressable>
          <Pressable
            style={[s.ctrlBtn, { backgroundColor: C.panel, borderColor: C.border }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); api.buzzerOff(); }}
          >
            <View style={[s.ctrlBtnShadow, { shadowColor: C.shadowDark }]} />
            <View style={[s.ctrlBtnInner, { shadowColor: C.shadowLight }]} />
            <View style={s.ctrlBtnContent}>
              <Ionicons name="volume-mute" size={18} color={C.dim} />
              <Text style={[s.ctrlLabel, { color: C.dim }]}>Silence</Text>
            </View>
          </Pressable>
        </View>

        {/* Fire event log */}
        {showLog && (
          <View style={[s.logCard, { backgroundColor: C.panel, borderColor: C.border }]}>
            <View style={[s.logCardShadow, { shadowColor: C.shadowDark }]} />
            <View style={[s.logCardInner, { shadowColor: C.shadowLight }]} />
            <View style={s.logCardContent}>
              <View style={[s.logHeader, { backgroundColor: C.surface }]}>
                <View style={s.logTitleRow}>
                  <Ionicons name="flame" size={15} color={C.red} />
                  <Text style={[s.logTitle, { color: C.amber }]}>Fire Event Log</Text>
                  {log.length > 0 && (
                    <View style={[s.logCountBadge, { backgroundColor: C.redBg }]}>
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
                            ? { backgroundColor: C.redBg,   borderColor: C.redBdr }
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

        <View style={{ height: 24 }} />
      </ScrollView>
      <IpSettingsModal visible={showIpModal} onClose={() => setShowIpModal(false)} />
    </SafeAreaView>
  );
}


const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, gap: 14 },

  gaugeCard: {
    borderWidth: 1,
    borderRadius: R.lg,
    paddingVertical: 16, paddingHorizontal: 8, gap: 14, alignItems: 'center',
    overflow: 'hidden',
    // Flat surface
    shadowColor: 'rgba(0,0,0,0.2)',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0,
    shadowRadius: 12,
    elevation: 0,
  },
  gaugeCardShadow: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 0,
    shadowRadius: 14,
  },
  gaugeCardInner: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    shadowOffset: { width: -4, height: -4 },
    shadowOpacity: 0,
    shadowRadius: 10,
  },
  gaugeCardContent: {
    alignItems: 'center', gap: 14, width: '100%',
  },
  statsRow: { flexDirection: 'row', width: '100%', borderTopWidth: 1, paddingTop: 12 },
  statCell: { flex: 1, alignItems: 'center', gap: 3, borderRightWidth: 1, paddingVertical: 4 },
  statLabel: { fontFamily: F.mono, fontSize: 11, letterSpacing: 0 },
  statVal:   { fontFamily: F.bold, fontSize: 20, letterSpacing: -0.5 },

  pumpCard: {
    borderRadius: R.lg,
    overflow: 'hidden',
    shadowColor: 'rgba(0,0,0,0.15)',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0,
    shadowRadius: 8,
    elevation: 0,
  },
  pumpCardShadow: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0,
    shadowRadius: 10,
  },
  pumpCardInner: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    shadowOffset: { width: -3, height: -3 },
    shadowOpacity: 0,
    shadowRadius: 8,
  },
  pumpCardContent: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, paddingHorizontal: 16, paddingVertical: 14,
  },
  pumpText: { fontFamily: F.bold, fontSize: 12, letterSpacing: 0.3 },

  controlRow: { flexDirection: 'row', gap: 12 },
  ctrlBtn: {
    flex: 1,
    borderRadius: R.lg,
    overflow: 'hidden',
    shadowColor: 'rgba(0,0,0,0.2)',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0,
    shadowRadius: 8,
    elevation: 0,
  },
  ctrlBtnShadow: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0,
    shadowRadius: 10,
  },
  ctrlBtnInner: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    shadowOffset: { width: -3, height: -3 },
    shadowOpacity: 0,
    shadowRadius: 8,
  },
  ctrlBtnContent: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14,
  },
  ctrlLabel: { fontFamily: F.bold, fontSize: 13, letterSpacing: 0.3 },

  logCard: {
    borderRadius: R.lg,
    overflow: 'hidden',
    shadowColor: 'rgba(0,0,0,0.15)',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0,
    shadowRadius: 8,
    elevation: 0,
  },
  logCardShadow: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0,
    shadowRadius: 10,
  },
  logCardInner: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    shadowOffset: { width: -3, height: -3 },
    shadowOpacity: 0,
    shadowRadius: 8,
  },
  logCardContent: { overflow: 'hidden' },
  logHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 12,
  },
  logTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  logTitle: { fontFamily: F.bold, fontSize: 13, letterSpacing: 0.3 },
  logCountBadge: { borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  logCountTxt: { fontFamily: F.bold, fontSize: 10 },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  clearTxt: { fontFamily: F.mono, fontSize: 10 },
  emptyLog: { alignItems: 'center', paddingVertical: 36, gap: 8 },
  emptyTxt: { fontFamily: F.bold, fontSize: 13 },
  emptySubTxt: { fontFamily: F.mono, fontSize: 10, textAlign: 'center', paddingHorizontal: 24 },
  logRow: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 14, paddingVertical: 14, gap: 12 },
  logIconCol: { alignItems: 'center', gap: 4, paddingTop: 2 },
  logFlameCircle: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  logIdxTxt: { fontFamily: F.mono, fontSize: 8 },
  logBody: { flex: 1, gap: 5 },
  logTimeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  logTime: { fontFamily: F.bold, fontSize: 14, letterSpacing: 0.2 },
  logDate: { fontFamily: F.mono, fontSize: 10 },
  logChips: { flexDirection: 'row', gap: 5, flexWrap: 'wrap' },
  logChip: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 },
  logChipTxt: { fontFamily: F.mono, fontSize: 9 },
  activeBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 },
  activeDot: { width: 6, height: 6, borderRadius: 3 },
  activeTxt: { fontFamily: F.bold, fontSize: 9 },
  logClearedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  logClearedTxt: { fontFamily: F.mono, fontSize: 9 },
  statusPill: { borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4, alignSelf: 'flex-start', marginTop: 2 },
  statusPillTxt: { fontFamily: F.bold, fontSize: 11, letterSpacing: 0 },
});
