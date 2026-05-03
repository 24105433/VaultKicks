import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { listAddresses } from '../api/addresses.js';
import AccountInfoSection from '../components/profile/AccountInfoSection.jsx';
import ChangePasswordSection from '../components/profile/ChangePasswordSection.jsx';
import AddressesSection from '../components/profile/AddressesSection.jsx';

export default function ProfilePage() {
  const status = useAuthStore((s) => s.status);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [searchParams] = useSearchParams();
  const fromCheckout = searchParams.get('reason') === 'checkout';

  const [hasAddresses, setHasAddresses] = useState(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      navigate('/login', { replace: true });
    }
  }, [status, navigate]);

  useEffect(() => {
    if (status !== 'authenticated' || !fromCheckout) return;
    const check = async () => {
      try {
        const list = await listAddresses();
        setHasAddresses(list.length > 0);
      } catch {
        setHasAddresses(false);
      }
    };
    check();
    const id = setInterval(check, 3000);
    return () => clearInterval(id);
  }, [status, fromCheckout]);

  if (status !== 'authenticated') {
    return <p className="text-neutral-400">Loading…</p>;
  }

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    await logout();
    navigate('/');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Your profile</h1>
      <p className="text-sm text-neutral-400 mb-8">
        Manage your account info, password, and shipping addresses.
      </p>

      {fromCheckout && hasAddresses === null && (
        <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-5 mb-6">
          <p className="text-sm text-neutral-400">Checking your saved addresses…</p>
        </div>
      )}
      {fromCheckout && hasAddresses === true && (
        <div className="rounded-lg border p-5 mb-6 bg-green-950 border-green-900">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-green-300">Address added — you can continue to checkout.</p>
            <button
              type="button"
              onClick={() => navigate('/checkout/review')}
              className="btn-primary !px-4 !py-2 text-sm"
            >
              Continue to checkout
            </button>
          </div>
        </div>
      )}
      {fromCheckout && hasAddresses === false && (
        <div className="rounded-lg border p-5 mb-6 bg-amber-950 border-amber-900">
          <p className="text-sm text-amber-300">
            You need a shipping address to check out. Add one in the Saved addresses section below.
          </p>
        </div>
      )}

      <AccountInfoSection />
      <ChangePasswordSection />
      <AddressesSection />

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 mb-6 text-center">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="text-sm text-red-400 hover:text-red-300 disabled:opacity-50"
        >
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </div>
  );
}
