import { dashboardStorage } from '../../demo/request';
import { useEffect, useState } from 'react';
import { localDay } from './ledger';

export function useToday() {
  const [day, setDay] = useState(localDay);
  useEffect(() => {
    const update = () => setDay(localDay());
    const timer = setInterval(update, 30000);
    window.addEventListener('focus', update);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', update);
    };
  }, []);
  return day;
}

// Never share chat text or demo actions between different users of the shared account.
export function useDemo(sessionId) {
  const [demo, setDemo] = useState(() => {
    try {
      const cached = JSON.parse(sessionStorage.getItem(dashboardStorage));
      if (cached?.sessionId === sessionId) return cached;
    } catch {
      /* Storage may be disabled. */
    }
    return { sessionId, start: localDay(), requests: [], withdrawals: [], messages: [] };
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(dashboardStorage, JSON.stringify(demo));
    } catch {
      /* Keep the current view usable in memory. */
    }
  }, [demo]);
  function append(key, item) {
    setDemo((prev) => ({ ...prev, [key]: [...prev[key], item] }));
  }
  return { demo, append };
}
