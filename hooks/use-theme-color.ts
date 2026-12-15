import { type ThemeColors } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof ThemeColors
) {
  const { C, mode } = useTheme();
  return props[mode] ?? C[colorName];
}
