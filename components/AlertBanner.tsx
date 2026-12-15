import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { F } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

type Props = { fire: boolean; estop: boolean; online: boolean };

export function AlertBanner({ fire, estop, online }: Props) {
  const { C } = useTheme();
  if (!fire && !estop && online) return null;
  const state = estop
    ? { color: C.red, icon: 'stop-circle-outline' as const, text: 'Emergency stop active' }
    : fire
      ? { color: C.red, icon: 'flame-outline' as const, text: 'Fire detected - suppressing' }
      : { color: C.dim, icon: 'cloud-offline-outline' as const, text: 'Waiting for controller connection' };
  return (
    <View accessibilityRole="alert" style={[s.banner, { borderColor: state.color, backgroundColor: C.surface }]}>
      <Ionicons name={state.icon} size={17} color={state.color} />
      <Text style={[s.text, { color: state.color }]}>{state.text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 9, marginHorizontal: 16, marginTop: 16, paddingVertical: 11, paddingHorizontal: 12, borderLeftWidth: 2 },
  text: { fontFamily: F.bold, fontSize: 12, flexShrink: 1, lineHeight: 18 },
});
