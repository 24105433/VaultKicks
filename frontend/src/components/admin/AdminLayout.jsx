import { NavLink, Outlet, Link } from 'react-router-dom';
import AppBrandLink from '../AppBrandLink.jsx';

export default function AdminLayout() {
  const sidebarLinkClass = ({ isActive }) =>
    `block px-3 py-2 text-sm rounded transition-colors ${
      isActive
        ? 'bg-cream-dark text-ink font-medium'
        : 'text-ink-soft hover:text-ink hover:bg-cream-dark'
    }`;

  return (
    <div className="min-h-screen bg-cream text-ink flex flex-col">
      <header className="border-b border-cream-border bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 h-16 flex items-center">
          <AppBrandLink variant="admin" />
        </div>
      </header>
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-[14rem_1fr] gap-8">
      <aside className="lg:sticky lg:top-20 h-fit">
        <div className="bg-white border border-cream-border rounded-lg p-4">
          <p className="text-xs uppercase tracking-wider text-ink-faint mb-3 px-3">Admin</p>
          <nav className="space-y-1">
            <NavLink to="/admin/products" className={sidebarLinkClass}>
              Products
            </NavLink>
            <NavLink to="/admin/orders" className={sidebarLinkClass}>
              Orders
            </NavLink>
          </nav>
          <div className="mt-6 pt-4 border-t border-cream-border px-3">
            <Link to="/" className="text-xs text-ink-faint hover:text-ink">
              ← Back to store
            </Link>
          </div>
        </div>
      </aside>
      <main className="min-w-0">
        <Outlet />
      </main>
      </div>
    </div>
  );
}
