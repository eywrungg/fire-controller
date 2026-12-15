import { StyleSheet, Text, View } from 'react-native';
import { F } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

type Props = { angle: number; locked: boolean; online?: boolean };
const SIZE = 180;

export function RadarGauge({ angle, locked, online = true }: Props) {
  const { C } = useTheme();
  const color = !online ? C.dim : locked ? C.red : C.amber;
  const label = !online ? 'Waiting for device' : locked ? 'Target locked' : 'Monitoring sweep';
  const rotation = Math.max(30, Math.min(150, angle)) - 90;
  return (
    <View style={s.container}>
      <View accessibilityLabel={online ? `Sensor direction ${angle} degrees` : 'Sensor direction unavailable'} style={[s.gauge, { borderColor: C.borderHi }]}>
        <View style={[s.ring, { width: 120, height: 120, borderColor: C.border }]} />
        <View style={[s.ring, { width: 60, height: 60, borderColor: C.border }]} />
        <View style={[s.horizontal, { backgroundColor: C.border }]} />
        <View style={[s.vertical, { backgroundColor: C.border }]} />
        <View style={[s.arm, { transform: [{ rotate: `${rotation}deg` }] }]}>
          <View style={[s.needle, { backgroundColor: online ? color : C.borderHi }]} />
        </View>
        <View style={[s.center, { backgroundColor: color }]} />
      </View>
      <Text style={[s.angle, { color: C.white }]}>{online ? `${angle}\u00b0` : '\u2014'}</Text>
      <Text style={[s.status, { color }]}>{label}</Text>
      <View style={s.range}>
        {[30, 90, 150].map((value) => <Text key={value} style={[s.tick, { color: C.dim }]}>{value}{'\u00b0'}</Text>)}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: 8 },
  gauge: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderWidth: 1, borderRadius: 999 },
  horizontal: { position: 'absolute', width: SIZE - 24, height: 1 },
  vertical: { position: 'absolute', height: SIZE - 24, width: 1 },
  arm: { position: 'absolute', width: SIZE, height: SIZE },
  needle: { position: 'absolute', top: 12, left: SIZE / 2 - 1, width: 2, height: SIZE / 2 - 12 },
  center: { width: 7, height: 7, borderRadius: 4 },
  angle: { fontFamily: F.mono, fontSize: 34, fontWeight: '500', marginTop: 16, letterSpacing: -1 },
  status: { fontFamily: F.bold, fontSize: 12, marginTop: 5 },
  range: { flexDirection: 'row', justifyContent: 'space-between', width: SIZE, marginTop: 18 },
  tick: { fontFamily: F.mono, fontSize: 10 },
});
