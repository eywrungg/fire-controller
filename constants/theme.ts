import { Platform } from 'react-native';

const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' })!;
const SANS = Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui' })!;

export const DARK = {
  bg: '#09090b', surface: '#111114', panel: '#17171b', raised: '#222227',
  border: '#333339', borderHi: '#62626c',
  white: '#fafafa', bright: '#e4e4e7', mid: '#b0b0ba', dim: '#a1a1aa', ghost: '#303036',
  amber: '#ff8a24', amberDim: '#ea580c', amberBg: '#222227', amberBdr: '#8a4920', amberGlow: 'transparent',
  green: '#25d366', greenDim: '#16a34a', greenBg: '#222227', greenBdr: '#237a42',
  red: '#ff5148', redDim: '#dc2626', redBg: '#222227', redBdr: '#a23b36', redGlow: 'transparent',
  cyan: '#16c6dd', cyanDim: '#0891b2', cyanBg: '#222227', cyanBdr: '#287b89',
  onAccent: '#111114', shadowDark: 'transparent', shadowLight: 'transparent',
};

export const LIGHT = {
  bg: '#f4f4f5', surface: '#ffffff', panel: '#ffffff', raised: '#ededf0',
  border: '#d8d8de', borderHi: '#888891',
  white: '#18181b', bright: '#27272a', mid: '#52525b', dim: '#62626c', ghost: '#d8d8de',
  amber: '#b45309', amberDim: '#9a3412', amberBg: '#ededf0', amberBdr: '#b45309', amberGlow: 'transparent',
  green: '#087b3d', greenDim: '#166534', greenBg: '#ededf0', greenBdr: '#087b3d',
  red: '#c5202b', redDim: '#991b1b', redBg: '#ededf0', redBdr: '#c5202b', redGlow: 'transparent',
  cyan: '#006c80', cyanDim: '#155e75', cyanBg: '#ededf0', cyanBdr: '#006c80',
  onAccent: '#ffffff', shadowDark: 'transparent', shadowLight: 'transparent',
};

export type ThemeColors = typeof DARK;
export const F = { mono: MONO, bold: SANS, display: SANS };
export const R = { xs: 4, sm: 6, md: 8, lg: 10, pill: 999 };
export const C = LIGHT;
