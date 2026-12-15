import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { F, R } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

type Props = { clock: string; online: boolean; logCount: number; logOpen: boolean; onSettings: () => void; onToggleLog: () => void };

export function ControllerHeader({ clock, online, logCount, logOpen, onSettings, onToggleLog }: Props) {
  const { C, mode, toggle } = useTheme();
  const actions = [
    { label: 'Device settings', icon: 'settings-outline' as const, onPress: onSettings },
    { label: `Switch to ${mode === 'dark' ? 'light' : 'dark'} theme`, icon: mode === 'dark' ? 'sunny-outline' as const : 'moon-outline' as const, onPress: toggle },
    { label: `${logOpen ? 'Hide' : 'Show'} event history (${logCount} events)`, icon: 'time-outline' as const, onPress: onToggleLog },
  ];
  return (
    <View style={[s.header, { backgroundColor: C.bg, borderColor: C.border }]}>
      <View style={s.row}>
        <Text style={[s.title, { color: C.white }]}>PyroWatch</Text>
        <View style={s.connection}>
          <View style={[s.dot, { backgroundColor: online ? C.green : C.dim }]} />
          <Text style={[s.connectionText, { color: online ? C.green : C.dim }]}>{online ? 'Connected' : 'Offline'}</Text>
        </View>
      </View>
      <View style={s.row}>
        <Text style={[s.clock, { color: C.dim }]}>{clock}</Text>
        <View style={s.actions}>
          {actions.map((action) => (
            <Pressable key={action.label} accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress}
              style={({ pressed }) => [s.button, { borderColor: C.border, backgroundColor: pressed ? C.raised : C.surface }]}>
              <Ionicons name={action.icon} size={18} color={C.bright} />
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) + 12 : 16, paddingBottom: 16, borderBottomWidth: 1, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { fontFamily: F.display, fontWeight: '700', fontSize: 24, letterSpacing: -0.8 },
  connection: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  connectionText: { fontFamily: F.bold, fontSize: 12 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  clock: { fontFamily: F.mono, fontSize: 12 },
  actions: { flexDirection: 'row', gap: 8 },
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: R.sm },
});
