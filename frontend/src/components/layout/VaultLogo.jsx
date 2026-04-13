import { Link } from 'react-router-dom';

function PadlockIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M7 11V8a5 5 0 0110 0v3"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <rect
        x="5"
        y="11"
        width="14"
        height="10"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <circle cx="12" cy="16" r="1.25" fill="currentColor" />
    </svg>
  );
}

export function VaultLogo({ to = '/', large = false, className = '' }) {
  const textCls = large
    ? 'text-5xl sm:text-6xl md:text-[4.5rem]'
    : 'text-xl sm:text-2xl';
  return (
    <Link
      to={to}
      className={`flex items-center gap-1.5 sm:gap-2 ${className}`}
    >
      <PadlockIcon
        className={`shrink-0 text-vault-accent ${large ? 'h-10 w-10 sm:h-12 sm:w-12' : 'h-7 w-7 sm:h-8 sm:w-8'}`}
      />
      <span
        className={`font-display ${textCls} tracking-tight leading-none flex`}
      >
        <span className="text-vault-accent">VAULT</span>
        <span className="text-vault-text">KICKS</span>
      </span>
    </Link>
  );
}
