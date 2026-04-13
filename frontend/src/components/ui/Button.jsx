export function Button({
  children,
  variant = 'primary',
  className = '',
  disabled,
  type = 'button',
  ...rest
}) {
  const base =
    'inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none';
  const variants = {
    primary: 'bg-vault-accent text-vault-bg hover:bg-vault-accent/90',
    secondary:
      'border border-vault-border bg-vault-card text-vault-text hover:border-vault-accent/50',
    danger: 'bg-vault-danger text-white hover:bg-red-600',
    ghost: 'text-vault-text-secondary hover:text-vault-text hover:bg-vault-card',
  };
  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant] || variants.primary} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
