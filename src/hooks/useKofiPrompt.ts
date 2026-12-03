import {useCallback, useEffect, useRef, useState} from 'react';

const INITIAL_DELAY_MS = 120_000; // 2 minutes
const RESCHEDULE_DELAY_MS = 600_000; // 10 minutes

export function useKofiPrompt() {
  const [isVisible, setIsVisible] = useState(false);
  const nextShowAtRef = useRef<number>(Date.now() + INITIAL_DELAY_MS);
  const timerRef = useRef<number | null>(null);

  const scheduleCheck = useCallback((delayMs: number) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    nextShowAtRef.current = Date.now() + delayMs;
    timerRef.current = window.setTimeout(() => {
      if (document.visibilityState === 'visible') {
        setIsVisible(true);
      }
    }, delayMs);
  }, []);

  useEffect(() => {
    scheduleCheck(INITIAL_DELAY_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !isVisible) {
        const remaining = nextShowAtRef.current - Date.now();
        if (remaining <= 0) {
          setIsVisible(true);
        } else {
          scheduleCheck(remaining);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isVisible, scheduleCheck]);

  const dismissAndReschedule = useCallback(() => {
    setIsVisible(false);
    scheduleCheck(RESCHEDULE_DELAY_MS);
  }, [scheduleCheck]);

  return {
    isVisible,
    dismissAndReschedule,
  };
}
