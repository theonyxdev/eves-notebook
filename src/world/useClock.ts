import { useEffect, useState } from 'react';

/** Re-renders on every animation frame and returns the time in seconds. Pauses with the tab. */
export function useClock(): number {
  const [t, setT] = useState(() => performance.now() / 1000);
  useEffect(() => {
    let id = requestAnimationFrame(function tick(ms) {
      setT(ms / 1000);
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, []);
  return t;
}
