import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { useCartStore } from '../stores/cartStore.js';

export default function Navbar() {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const cartCount = useCartStore((s) => s.totalItemCount);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-white' : 'text-neutral-400 hover:text-white'
    }`;

  return (
    <header className="border-b border-neutral-800 bg-black sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/" className="text-xl font-bold tracking-tight">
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

        <div className="flex items-center gap-4">
          {status === 'authenticated' && (
            <Link
              to="/cart"
              className="relative text-sm text-neutral-400 hover:text-white transition-colors"
              aria-label="Cart"
            >
              Cart
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-4 min-w-[1.25rem] h-5 px-1.5 inline-flex items-center justify-center bg-white text-black text-xs font-semibold rounded-full">
                  {cartCount}
                </span>
              )}
            </Link>
          )}
          {status === 'authenticated' ? (
            <>
              <Link
                to="/profile"
                className="text-sm text-neutral-400 hover:text-white transition-colors hidden sm:inline"
              >
                {user?.firstName || user?.email}
              </Link>
              <button
                onClick={handleLogout}
                className="text-sm text-neutral-400 hover:text-white transition-colors"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm text-neutral-400 hover:text-white transition-colors"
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
