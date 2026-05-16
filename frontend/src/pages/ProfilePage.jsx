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
  const checkoutMode = searchParams.get('checkoutMode');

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
    return <p className="text-ink-soft">Loading…</p>;
  }

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    await logout();
    navigate('/');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-2 text-ink">Your profile</h1>
      <p className="text-sm text-ink-soft mb-8">
        Manage your account info, password, and shipping addresses.
      </p>

      {fromCheckout && hasAddresses === null && (
        <div className="rounded-lg border border-cream-border bg-white p-5 mb-6">
          <p className="text-sm text-ink-soft">Checking your saved addresses…</p>
        </div>
      )}
      {fromCheckout && hasAddresses === true && (
        <div className="rounded-lg border p-5 mb-6 bg-success-soft border-success/30">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-success">Address added — you can continue to checkout.</p>
            <button
              type="button"
              onClick={() =>
                navigate(checkoutMode === 'buynow' ? '/checkout?mode=buynow' : '/checkout')
              }
              className="btn-primary !px-4 !py-2 text-sm"
            >
              Continue to checkout
            </button>
          </div>
        </div>
      )}
      {fromCheckout && hasAddresses === false && (
        <div className="rounded-lg border p-5 mb-6 bg-warning-soft border-warning/30">
          <p className="text-sm text-warning">
            You need a shipping address to check out. Add one in the Saved addresses section below.
          </p>
        </div>
      )}

      <AccountInfoSection />
      <ChangePasswordSection />
      <AddressesSection />

      <div className="text-center py-6">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="text-sm text-danger hover:text-danger/80 underline disabled:opacity-50"
        >
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </div>
  );
}
