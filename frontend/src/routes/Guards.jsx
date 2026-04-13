import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';

export function CustomerAuthRoute({ children }) {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();
  if (!isAuthenticated) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  return children;
}

export function AdminRoute({ children }) {
  const { isAuthenticated, currentUser } = useAuthStore();
  if (!isAuthenticated || currentUser?.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }
  return children;
}
