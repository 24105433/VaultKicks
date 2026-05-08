import { useState } from 'react';
import { changePassword } from '../../api/profile.js';

export default function ChangePasswordSection() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (newPassword !== confirmNewPassword) {
      setError("New passwords don't match.");
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }

    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (e) {
      if (e.errorCode === 'INVALID_CURRENT_PASSWORD') {
        setError('Current password is incorrect.');
      } else {
        setError(e.message || 'Could not change password');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-white border border-cream-border rounded-lg p-6 mb-6">
      <h2 className="font-semibold text-lg mb-4 text-ink">Change password</h2>

      {error && (
        <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded px-4 py-3 mb-4">
          {error}
        </p>
      )}
      {success && (
        <p className="text-sm text-success bg-success-soft border border-success/30 rounded px-4 py-3 mb-4">
          Password updated.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Current password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            disabled={saving}
            className="input-field"
            autoComplete="current-password"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">New password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            disabled={saving}
            minLength={8}
            className="input-field"
            autoComplete="new-password"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Confirm new password</label>
          <input
            type="password"
            value={confirmNewPassword}
            onChange={(e) => setConfirmNewPassword(e.target.value)}
            required
            disabled={saving}
            className="input-field"
            autoComplete="new-password"
          />
        </div>
        <button
          type="submit"
          disabled={saving || !currentPassword || !newPassword || !confirmNewPassword}
          className="btn-primary"
        >
          {saving ? 'Changing…' : 'Change password'}
        </button>
      </form>
    </section>
  );
}
