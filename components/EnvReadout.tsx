import { StyleSheet, Text, View } from 'react-native';
import { F, R } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

type Props = { temp: number; humi: number; tAlarm: boolean; fire: boolean; gas?: boolean; gasLabel?: string; mq2?: number; mq2Alarm?: boolean; online?: boolean };

export function EnvReadout({ temp, humi, tAlarm, fire, gas, gasLabel, mq2Alarm, online = true }: Props) {
  const { C } = useTheme();
  const gasAlert = Boolean(gas || mq2Alarm);
  const hasAlert = fire || tAlarm || gasAlert;
  const detection = !online ? 'No data' : fire && gasAlert ? 'Fire + gas' : fire ? 'Fire' : gasAlert ? 'Gas' : tAlarm ? 'Heat' : 'Clear';
  const metrics = [
    { label: 'Temperature', value: online ? `${temp.toFixed(1)}\u00b0` : '\u2014', color: online && tAlarm ? C.red : C.bright, detail: 'degrees Celsius' },
    { label: 'Humidity', value: online ? `${Math.round(humi)}%` : '\u2014', color: C.bright, detail: 'relative humidity' },
    { label: 'Detection', value: detection, color: !online ? C.dim : hasAlert ? C.red : C.green, detail: gasAlert ? gasLabel || 'Gas detected' : detection },
  ];
  return (
    <View style={s.row}>
      {metrics.map((metric) => (
        <View key={metric.label} accessibilityLabel={`${metric.label}: ${metric.value}, ${metric.detail}`} style={[s.metric, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Text style={[s.label, { color: C.dim }]}>{metric.label}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[s.value, { color: metric.color }]}>{metric.value}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', marginHorizontal: 16, marginTop: 14, marginBottom: 4, gap: 8 },
  metric: { flex: 1, minWidth: 0, minHeight: 74, padding: 11, gap: 10, borderWidth: 1, borderRadius: R.md },
  label: { fontFamily: F.bold, fontSize: 10 },
  value: { fontFamily: F.mono, fontSize: 19, fontWeight: '500', letterSpacing: -0.6 },
});
