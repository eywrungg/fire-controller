import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { F } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

type Props = { fire: boolean; pump: boolean; mode: 'auto' | 'manual'; online?: boolean };

export function StatusMatrix({ fire, pump, mode, online = true }: Props) {
  const { C } = useTheme();
  const items = [
    { label: 'Sensor', value: !online ? 'Offline' : fire ? 'Fire detected' : 'Monitoring', icon: 'scan-outline' as const, color: !online ? C.dim : fire ? C.red : C.green },
    { label: 'Pump', value: !online ? 'Unknown' : pump ? 'Running' : 'Standby', icon: 'water-outline' as const, color: !online ? C.dim : pump ? C.cyan : C.bright },
    { label: 'Mode', value: mode === 'auto' ? 'Automatic' : 'Manual', icon: mode === 'auto' ? 'radio-outline' as const : 'game-controller-outline' as const, color: C.bright },
  ];
  return (
    <View style={[s.row, { borderColor: C.border }]}>
      {items.map((item, index) => (
        <View key={item.label} style={[s.cell, index < items.length - 1 && { borderRightWidth: 1, borderColor: C.border }]}>
          <Text style={[s.label, { color: C.dim }]}>{item.label}</Text>
          <View style={s.valueRow}>
            <Ionicons name={item.icon} size={15} color={item.color} />
            <Text style={[s.value, { color: item.color }]}>{item.value}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', marginHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  cell: { flex: 1, paddingHorizontal: 8, gap: 8 },
  label: { fontFamily: F.bold, fontSize: 11 },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  value: { fontFamily: F.bold, fontWeight: '600', fontSize: 11, flexShrink: 1 },
});
