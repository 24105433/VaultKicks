import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { VaultLogo } from './VaultLogo.jsx';

const items = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/inventory', label: 'Inventory' },
  { to: '/admin/verification', label: 'Verification' },
  { to: '/admin/orders', label: 'Orders' },
];

const navCls =
  'block rounded-lg px-3 py-2 text-sm font-medium transition-colors';

export function AdminSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-vault-border bg-vault-bg px-4 py-3">
        <VaultLogo to="/admin" />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-lg border border-vault-border px-3 py-1.5 text-sm"
        >
          Menu
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/70 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed left-0 top-0 z-50 h-full w-56 border-r border-vault-border bg-vault-bg-secondary p-4 transition-transform ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="mb-8 flex items-center justify-between lg:block">
          <VaultLogo to="/admin" />
          <button
            type="button"
            className="rounded-lg p-2 text-vault-text-secondary hover:text-vault-text lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <nav className="flex flex-col gap-1" onClick={() => setMobileOpen(false)}>
          {items.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `${navCls} ${isActive ? 'bg-vault-card text-vault-accent' : 'text-vault-text-secondary hover:bg-vault-card hover:text-vault-text'}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <NavLink
          to="/"
          className="mt-8 block text-xs text-vault-muted hover:text-vault-accent"
        >
          ← Back to store
        </NavLink>
      </aside>
    </>
  );
}
