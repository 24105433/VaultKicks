import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToastStore } from '../../stores/toastStore.js';

const styles = {
  success: 'border-vault-success/50 bg-vault-bg-secondary text-vault-success',
  error: 'border-vault-danger/50 bg-vault-bg-secondary text-vault-danger',
  info: 'border-vault-accent/50 bg-vault-bg-secondary text-vault-accent',
};

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[200] flex max-w-sm flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={() => removeToast(t.id)} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({ toast: t, onDismiss }) {
  useEffect(() => {
    const id = setTimeout(onDismiss, 3000);
    return () => clearTimeout(id);
  }, [onDismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      className={`pointer-events-auto rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ${styles[t.type] || styles.info}`}
    >
      {t.message}
    </motion.div>
  );
}
