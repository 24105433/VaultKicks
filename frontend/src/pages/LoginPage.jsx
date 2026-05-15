import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';

export default function LoginPage() {
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Where to redirect after successful login (query `redirect` wins over router state).
  const redirectQuery = searchParams.get('redirect');
  const fromState = location.state?.from?.pathname;
  const redirectTarget =
    redirectQuery && redirectQuery.startsWith('/') ? redirectQuery : (fromState || '/');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(redirectTarget, { replace: true });
    } catch (e) {
      setError(e.message || 'Login failed');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12">
      <h1 className="text-3xl font-bold mb-2 text-ink">Log in</h1>
      <p className="text-ink-soft mb-8">Welcome back.</p>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm text-ink mb-2">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm text-ink mb-2">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
            placeholder="Your password"
          />
        </div>

        {error && (
          <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded px-4 py-3">
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="text-sm text-ink-soft mt-6 text-center">
        Don't have an account?{' '}
        <Link to="/register" className="text-teal hover:text-teal-dark hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
