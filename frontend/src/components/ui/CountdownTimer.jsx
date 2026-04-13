import { useEffect, useState, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';

function formatMMSS(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CountdownTimer({ initialSeconds = 600, onExpire }) {
  const [left, setLeft] = useState(initialSeconds);
  const fired = useRef(false);

  const tick = useCallback(() => {
    setLeft((t) => {
      if (t <= 1) {
        if (!fired.current) {
          fired.current = true;
          onExpire?.();
        }
        return 0;
      }
      return t - 1;
    });
  }, [onExpire]);

  useEffect(() => {
    if (left <= 0) return undefined;
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [left, tick]);

  const urgent = left > 0 && left < 60;

  return (
    <motion.div
      animate={urgent ? { opacity: [1, 0.65, 1] } : {}}
      transition={{ repeat: Infinity, duration: 1 }}
      className={`font-display text-4xl tracking-widest sm:text-5xl ${
        urgent ? 'text-vault-danger' : 'text-vault-accent'
      }`}
    >
      {formatMMSS(left)}
    </motion.div>
  );
}
