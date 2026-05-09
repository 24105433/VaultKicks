import { Link, NavLink } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { useCartStore } from '../stores/cartStore.js';

export default function Navbar() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const cartCount = useCartStore((s) => s.totalItemCount);

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-ink' : 'text-ink-soft hover:text-ink'
    }`;

  return (
    <header className="border-b border-cream-border bg-white sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/" className="text-xl font-bold tracking-tight text-ink">
            VaultKicks
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/catalog" className={navLinkClass}>
              Catalog
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-5">
          {status === 'authenticated' ? (
            <>
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `text-sm transition-colors ${
                    isActive ? 'text-ink' : 'text-ink-soft hover:text-ink'
                  }`
                }
              >
                {user?.firstName || user?.email}
              </NavLink>
              {user?.role === 'ADMIN' && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              )}
              <NavLink to="/orders" className={navLinkClass}>
                Orders
              </NavLink>
              <Link
                to="/cart"
                className="relative text-sm text-ink-soft hover:text-ink transition-colors"
                aria-label="Cart"
              >
                Cart
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-4 min-w-[1.25rem] h-5 px-1.5 inline-flex items-center justify-center bg-teal text-white text-xs font-semibold rounded-full">
                    {cartCount}
                  </span>
                )}
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm text-ink-soft hover:text-ink transition-colors"
              >
                Log in
              </Link>
              <Link to="/register" className="btn-primary !px-4 !py-2 text-sm">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
