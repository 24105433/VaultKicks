import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';

/**
 * Wraps protected routes. If user is not authenticated, redirects to /login
 * and stashes the original location so we can return there after login.
 */
export default function RequireAuth({ children }) {
  const status = useAuthStore((s) => s.status);
  const location = useLocation();

  if (status === 'bootstrapping') {
    // Should rarely render — App.jsx renders a loading shell during bootstrap.
    return null;
  }

  if (status !== 'authenticated') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
