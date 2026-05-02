import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';

export default function HomePage() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="py-16">
      <h1 className="text-5xl font-bold tracking-tight mb-4">
        Verified kicks. Direct from collectors.
      </h1>
      <p className="text-lg text-neutral-400 mb-8 max-w-2xl">
        Every pair authenticated by hand. No replicas, no fakes — just the real thing.
      </p>
      {user ? (
        <p className="text-neutral-400 mb-8">
          Welcome back, <span className="text-white">{user.firstName}</span>.
        </p>
      ) : null}
      <div className="flex gap-4">
        <Link to="/catalog" className="btn-primary">
          Browse catalog
        </Link>
        {!user && (
          <Link to="/register" className="btn-secondary">
            Create account
          </Link>
        )}
      </div>
    </div>
  );
}
