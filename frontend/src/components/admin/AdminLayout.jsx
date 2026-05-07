import { NavLink, Outlet, Link } from 'react-router-dom';

export default function AdminLayout() {
  const sidebarLinkClass = ({ isActive }) =>
    `block px-3 py-2 text-sm rounded transition-colors ${
      isActive
        ? 'bg-neutral-800 text-white'
        : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
    }`;

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[14rem_1fr] gap-8">
          <aside className="lg:sticky lg:top-8 h-fit">
            <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4">
              <div className="px-3 mb-4">
                <Link to="/" className="text-lg font-bold tracking-tight block hover:text-neutral-200 transition-colors">
                  VaultKicks
                </Link>
              </div>
              <p className="text-xs uppercase tracking-wider text-neutral-500 mb-3 px-3">Admin</p>
              <nav className="space-y-1">
                <NavLink to="/admin/products" className={sidebarLinkClass}>
                  Products
                </NavLink>
                <NavLink to="/admin/verification" className={sidebarLinkClass}>
                  Verification
                </NavLink>
                <NavLink to="/admin/orders" className={sidebarLinkClass}>
                  Orders
                </NavLink>
              </nav>
              <div className="mt-6 pt-4 border-t border-neutral-800 px-3">
                <Link to="/" className="text-xs text-neutral-500 hover:text-white">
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
    </div>
  );
}
