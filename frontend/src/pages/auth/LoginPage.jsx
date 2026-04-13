import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../stores/authStore.js';
import { Button } from '../../components/ui/Button.jsx';
import { toast } from '../../stores/toastStore.js';

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get('redirect') || '/';
  const login = useAuthStore((s) => s.login);
  const { register, handleSubmit, setValue } = useForm({
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(({ email, password }) => {
    const ok = login(email, password);
    if (!ok) {
      toast('Invalid credentials', 'error');
      return;
    }
    navigate(redirect.startsWith('/') ? redirect : '/', { replace: true });
  });

  return (
    <div className="mx-auto max-w-md px-4 py-16 md:px-6">
      <h1 className="font-display text-4xl tracking-wide text-vault-text">Login</h1>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div>
          <label className="text-xs text-vault-muted">Email</label>
          <input
            type="email"
            {...register('email', { required: true })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-vault-muted">Password</label>
          <input
            type="password"
            {...register('password', { required: true })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
          />
        </div>
        <Button type="submit" className="w-full">
          Login
        </Button>
      </form>

      <div className="mt-8 rounded-xl border border-vault-border bg-vault-bg-secondary p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-vault-muted">
          Demo login
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="secondary"
            className="flex-1 text-xs"
            onClick={() => {
              setValue('email', 'customer@vaultkicks.com');
              setValue('password', 'password123');
            }}
          >
            Login as Customer
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="flex-1 text-xs"
            onClick={() => {
              setValue('email', 'admin@vaultkicks.com');
              setValue('password', 'admin123');
            }}
          >
            Login as Admin
          </Button>
        </div>
      </div>

      <p className="mt-8 text-center text-sm text-vault-text-secondary">
        No account?{' '}
        <Link to="/register" className="text-vault-accent hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}
