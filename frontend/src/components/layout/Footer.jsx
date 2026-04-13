import { Link } from 'react-router-dom';
import { VaultLogo } from './VaultLogo.jsx';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-vault-border bg-vault-bg-secondary">
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div>
            <VaultLogo />
            <p className="mt-3 max-w-sm text-sm text-vault-text-secondary">
              Every pair, authenticity guaranteed. Premium resale, vault-verified.
            </p>
          </div>
          <div className="flex flex-wrap gap-8 text-sm">
            <div className="flex flex-col gap-2">
              <span className="font-semibold text-vault-text">Shop</span>
              <Link to="/catalog" className="text-vault-text-secondary hover:text-vault-accent">
                Catalog
              </Link>
              <Link to="/cart" className="text-vault-text-secondary hover:text-vault-accent">
                Cart
              </Link>
            </div>
            <div className="flex flex-col gap-2">
              <span className="font-semibold text-vault-text">Account</span>
              <Link to="/login" className="text-vault-text-secondary hover:text-vault-accent">
                Login
              </Link>
              <Link to="/support" className="text-vault-text-secondary hover:text-vault-accent">
                Support
              </Link>
            </div>
          </div>
        </div>
        <p className="mt-8 border-t border-vault-border pt-6 text-center text-xs text-vault-muted">
          © 2026 Vault Kicks. Prototype — demo only.
        </p>
      </div>
    </footer>
  );
}
