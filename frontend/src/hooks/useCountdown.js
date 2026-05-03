import { useEffect, useState } from 'react';

/**
 * Returns { totalSeconds, minutes, seconds, expired }, ticking each second.
 * Pass null/invalid to get expired=true immediately.
 */
export function useCountdown(targetIso) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!targetIso) return { totalSeconds: 0, minutes: 0, seconds: 0, expired: true };
  const target = new Date(targetIso).getTime();
  if (Number.isNaN(target)) return { totalSeconds: 0, minutes: 0, seconds: 0, expired: true };

  const totalSeconds = Math.max(0, Math.floor((target - now) / 1000));
  return {
    totalSeconds,
    minutes: Math.floor(totalSeconds / 60),
    seconds: totalSeconds % 60,
    expired: totalSeconds === 0,
  };
}
