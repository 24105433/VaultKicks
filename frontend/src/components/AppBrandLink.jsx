import { Link } from 'react-router-dom';

/**
 * Shared logo + wordmark for FR-016. Customer variant links to /; admin to /admin.
 */
export default function AppBrandLink({ variant = 'customer' }) {
  const to = variant === 'admin' ? '/admin' : '/';
  const alt = variant === 'admin' ? 'Vault Kicks admin' : 'Vault Kicks home';

  return (
    <Link
      to={to}
      className="flex items-center gap-2 shrink-0 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-white"
    >
      <img
        src="/vk.jpg"
        alt={alt}
        className="h-8 md:h-10 w-auto object-contain"
        decoding="async"
      />
      <span className="font-semibold text-ink text-base tracking-tight">Vault Kicks</span>
    </Link>
  );
}
