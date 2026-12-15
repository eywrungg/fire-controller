// hooks/useFireStatus.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { FireStatus, getStatus } from '../api/client';

const DEFAULT: FireStatus = {
  mode: 'auto', fire: false, pump: false, estop: false,
  locked: false, s1: 90, s2: 90, lock: 90,
  temp: 0, humi: 0, tAlarm: false,
  gas: false, gasLabel: '', mq2: 0, mq2Alarm: false,
};

export function useFireStatus(intervalMs = 2000) {
  const [status, setStatus]   = useState<FireStatus>(DEFAULT);
  const [online, setOnline]   = useState(false);
  const [loading, setLoading] = useState(true);

  const inFlight = useRef(false);
  const mounted  = useRef(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const poll = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const data = await getStatus();
      if (!mounted.current) return;
      if (data) { setStatus(data); setOnline(true); }
      else { setOnline(false); }
    } finally {
      inFlight.current = false;
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    // setTimeout chain — reschedules only after poll resolves
    // Prevents request pileup on slow ESP32 responses
    const schedule = () => {
      timerRef.current = setTimeout(async () => {
        await poll();
        if (mounted.current) schedule();
      }, intervalMs);
    };
    poll();
    schedule();
    return () => {
      mounted.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [poll, intervalMs]);

  return { status, online, loading, refresh: poll };
}
