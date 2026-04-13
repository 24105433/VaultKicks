import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { VaultLogo } from './VaultLogo.jsx';
import { useAuthStore } from '../../stores/authStore.js';
import { useCartStore } from '../../stores/cartStore.js';

const linkCls =
  'text-sm font-medium text-vault-text-secondary hover:text-vault-text transition-colors';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { isAuthenticated, currentUser, logout } = useAuthStore();
  const count = useCartStore((s) => s.itemCount());
  const bumpTs = useCartStore((s) => s.bumpTs);

  return (
    <header className="sticky top-0 z-40 border-b border-vault-border bg-vault-bg/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-6">
        <VaultLogo />

        <nav className="hidden md:flex items-center gap-8">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'text-vault-accent text-sm font-semibold' : linkCls)}>
            Home
          </NavLink>
          <NavLink to="/catalog" className={({ isActive }) => (isActive ? 'text-vault-accent text-sm font-semibold' : linkCls)}>
            Catalog
          </NavLink>
          <NavLink to="/support" className={({ isActive }) => (isActive ? 'text-vault-accent text-sm font-semibold' : linkCls)}>
            Support
          </NavLink>
        </nav>

        <div className="flex items-center gap-3 md:gap-4">
          <Link
            to="/cart"
            className="relative rounded-lg p-2 text-vault-text hover:bg-vault-card transition-colors"
            aria-label="Cart"
          >
            <motion.svg
              key={bumpTs}
              animate={bumpTs ? { scale: [1, 1.2, 1] } : {}}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l-1 12H6L5 9z"
              />
            </motion.svg>
            <AnimatePresence>
              {count > 0 && (
                <motion.span
                  key={count}
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.5 }}
                  className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-vault-accent px-1 text-[10px] font-bold text-vault-bg"
                >
                  {count > 99 ? '99+' : count}
                </motion.span>
              )}
            </AnimatePresence>
          </Link>

          <div className="hidden md:flex items-center gap-2">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center gap-2 rounded-lg border border-vault-border bg-vault-card px-3 py-1.5 text-sm hover:border-vault-accent/50"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-vault-accent text-xs font-bold text-vault-bg">
                    {(currentUser?.firstName?.[0] || '?')}
                    {(currentUser?.lastName?.[0] || '')}
                  </span>
                  <span className="max-w-[120px] truncate text-vault-text">
                    {currentUser?.firstName}
                  </span>
                </button>
                {menuOpen && (
                  <>
                    <button
                      type="button"
                      className="fixed inset-0 z-10 cursor-default"
                      aria-label="Close menu"
                      onClick={() => setMenuOpen(false)}
                    />
                    <div className="absolute right-0 top-full z-20 mt-1 w-44 rounded-lg border border-vault-border bg-vault-card py-1 shadow-xl">
                      {currentUser?.role === 'ADMIN' && (
                        <Link
                          to="/admin"
                          className="block px-3 py-2 text-sm hover:bg-vault-bg-secondary"
                          onClick={() => setMenuOpen(false)}
                        >
                          Admin
                        </Link>
                      )}
                      <Link
                        to="/profile"
                        className="block px-3 py-2 text-sm hover:bg-vault-bg-secondary"
                        onClick={() => setMenuOpen(false)}
                      >
                        Profile
                      </Link>
                      <Link
                        to="/orders"
                        className="block px-3 py-2 text-sm hover:bg-vault-bg-secondary"
                        onClick={() => setMenuOpen(false)}
                      >
                        Orders
                      </Link>
                      <button
                        type="button"
                        className="w-full px-3 py-2 text-left text-sm text-vault-danger hover:bg-vault-bg-secondary"
                        onClick={() => {
                          logout();
                          setMenuOpen(false);
                          navigate('/');
                        }}
                      >
                        Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-vault-text-secondary hover:text-vault-text"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-vault-accent px-3 py-1.5 text-sm font-semibold text-vault-bg"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="md:hidden rounded-lg p-2 text-vault-text hover:bg-vault-card"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label="Menu"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {open ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden overflow-hidden border-t border-vault-border bg-vault-bg"
          >
            <div className="flex flex-col gap-1 px-4 py-3">
              <NavLink to="/" onClick={() => setOpen(false)} className="py-2 text-sm">
                Home
              </NavLink>
              <NavLink to="/catalog" onClick={() => setOpen(false)} className="py-2 text-sm">
                Catalog
              </NavLink>
              <NavLink to="/support" onClick={() => setOpen(false)} className="py-2 text-sm">
                Support
              </NavLink>
              {isAuthenticated ? (
                <>
                  <NavLink to="/profile" onClick={() => setOpen(false)} className="py-2 text-sm">
                    Profile
                  </NavLink>
                  <NavLink to="/orders" onClick={() => setOpen(false)} className="py-2 text-sm">
                    Orders
                  </NavLink>
                  {currentUser?.role === 'ADMIN' && (
                    <NavLink to="/admin" onClick={() => setOpen(false)} className="py-2 text-sm">
                      Admin
                    </NavLink>
                  )}
                  <button
                    type="button"
                    className="py-2 text-left text-sm text-vault-danger"
                    onClick={() => {
                      logout();
                      setOpen(false);
                      navigate('/');
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)} className="py-2 text-sm">
                    Login
                  </Link>
                  <Link to="/register" onClick={() => setOpen(false)} className="py-2 text-sm font-semibold text-vault-accent">
                    Register
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
