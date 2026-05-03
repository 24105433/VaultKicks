import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import AccountInfoSection from '../components/profile/AccountInfoSection.jsx';
import ChangePasswordSection from '../components/profile/ChangePasswordSection.jsx';
import AddressesSection from '../components/profile/AddressesSection.jsx';

export default function ProfilePage() {
  const status = useAuthStore((s) => s.status);
  const navigate = useNavigate();

  useEffect(() => {
    if (status === 'unauthenticated') {
      navigate('/login', { replace: true });
    }
  }, [status, navigate]);

  if (status !== 'authenticated') {
    return <p className="text-neutral-400">Loading…</p>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Your profile</h1>
      <p className="text-sm text-neutral-400 mb-8">
        Manage your account info, password, and shipping addresses.
      </p>

      <AccountInfoSection />
      <ChangePasswordSection />
      <AddressesSection />
    </div>
  );
}
