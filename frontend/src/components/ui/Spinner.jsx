export function Spinner({ className = 'h-8 w-8' }) {
  return (
    <div
      className={`animate-spin rounded-full border-2 border-vault-border border-t-vault-accent ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}
