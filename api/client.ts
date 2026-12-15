// api/client.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'esp32_url';
let baseUrl = 'http://192.168.4.1';

// Load saved URL from AsyncStorage on startup
export async function loadSavedUrl(): Promise<void> {
  try {
    const savedUrl = await AsyncStorage.getItem(STORAGE_KEY);
    if (savedUrl) {
      baseUrl = savedUrl.startsWith('http') ? savedUrl : `http://${savedUrl}`;
    }
  } catch {
    // Keep default IP on error
  }
}

export const setBaseUrl = async (ip: string) => {
  baseUrl = ip.startsWith('http') ? ip : `http://${ip}`;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, baseUrl);
  } catch {
    // Ignore save errors
  }
};
export const getBaseUrl = () => baseUrl;

export interface FireStatus {
  mode:   'auto' | 'manual';
  fire:   boolean;
  gas:    boolean;
  gasLabel: string;
  pump:   boolean;
  estop:  boolean;
  locked: boolean;
  s1:     number;
  s2:     number;
  lock:   number;
  temp:   number;
  humi:   number;
  tAlarm: boolean;
  mq2:    number;
  mq2Alarm: boolean;
}

// Hard timeout — ESP32 WebServer is single-threaded.
// Without this, one slow response stalls the entire JS thread.
async function fetchWithTimeout(url: string, ms: number): Promise<Response | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(t);
    return res;
  } catch {
    clearTimeout(t);
    return null;
  }
}

// Fire-and-forget — never awaited, never blocks UI
function cmd(path: string): void {
  fetchWithTimeout(`${baseUrl}${path}`, 3000);
}

export async function getStatus(): Promise<FireStatus | null> {
  const res = await fetchWithTimeout(`${baseUrl}/status`, 5000);
  if (!res) return null;
  try { return (await res.json()) as FireStatus; }
  catch { return null; }
}

export const api = {
  getStatus,
  modeAuto:   () => cmd('/mode/auto'),
  modeManual: () => cmd('/mode/manual'),
  pumpOn:     () => cmd('/pump/on'),
  pumpOff:    () => cmd('/pump/off'),
  pumpSpeed:  (v: number) => cmd(`/pump/speed?v=${v}`),
  servo1:     (a: number) => cmd(`/s1?a=${a}`),
  servo2:     (a: number) => cmd(`/s2?a=${a}`),
  estop:      () => cmd('/estop'),
  estopClear: () => cmd('/estop/clear'),
  buzzerOff:  () => cmd('/buzzer/off'),
};
