// context/FireLogContext.tsx
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getStatus } from '../api/client';

const MAX_LOG = 50;

export type FireEvent = {
  id: string;
  detectedAt: number;
  clearedAt: number | null;
  angle: number;
  temp: number | null;
  humi: number | null;
};

type FireLogCtx = {
  log: FireEvent[];
  showLog: boolean;
  setShowLog: (v: boolean) => void;
  addEvent: (angle: number, temp: number | null, humi: number | null) => void;
  updateEvent: (id: string, updates: Partial<FireEvent>) => void;
  clearLog: () => void;
};

const FireLogContext = createContext<FireLogCtx>({
  log: [],
  showLog: false,
  setShowLog: () => {},
  addEvent: () => {},
  updateEvent: () => {},
  clearLog: () => {},
});

// Track fire state for deduplication
let lastFireState = false;
let lastEventId: string | null = null;

export function FireLogProvider({ children }: { children: React.ReactNode }) {
  const [log, setLog] = useState<FireEvent[]>([]);
  const [showLog, setShowLog] = useState(false);
  const mounted = useRef(true);

  // Poll for fire events from a single location
  useEffect(() => {
    const checkFire = async () => {
      try {
        const status = await getStatus();
        if (!status || !mounted.current) return;

        if (status.fire && !lastFireState) {
          // Fire just started - add new event
          const newEvent: FireEvent = {
            id: `fire_${Date.now()}`,
            detectedAt: Date.now(),
            clearedAt: null,
            angle: status.s1,
            temp: status.temp,
            humi: status.humi,
          };
          setLog(prev => [newEvent, ...prev].slice(0, MAX_LOG));
          lastEventId = newEvent.id;
        } else if (!status.fire && lastFireState && lastEventId) {
          // Fire cleared - update the last event
          setLog(prev => prev.map(e =>
            e.id === lastEventId ? { ...e, clearedAt: Date.now() } : e
          ));
          lastEventId = null;
        }

        lastFireState = status.fire;
      } catch {
        // Ignore errors - ESP32 might be offline
      }
    };

    const interval = setInterval(checkFire, 2000);
    checkFire(); // Initial check

    return () => {
      mounted.current = false;
      clearInterval(interval);
    };
  }, []);

  const addEvent = useCallback((angle: number, temp: number | null, humi: number | null) => {
    const newEvent: FireEvent = {
      id: `fire_${Date.now()}`,
      detectedAt: Date.now(),
      clearedAt: null,
      angle,
      temp,
      humi,
    };
    setLog(prev => [newEvent, ...prev].slice(0, MAX_LOG));
    lastEventId = newEvent.id;
  }, []);

  const updateEvent = useCallback((id: string, updates: Partial<FireEvent>) => {
    setLog(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
  }, []);

  const clearLog = useCallback(() => {
    setLog([]);
    lastEventId = null;
    lastFireState = false;
  }, []);

  return (
    <FireLogContext.Provider value={{ log, showLog, setShowLog, addEvent, updateEvent, clearLog }}>
      {children}
    </FireLogContext.Provider>
  );
}

export const useFireLog = () => useContext(FireLogContext);
