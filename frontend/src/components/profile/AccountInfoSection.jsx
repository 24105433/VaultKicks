import { useState } from 'react';
import { useAuthStore } from '../../stores/authStore.js';
import { updateProfile } from '../../api/profile.js';

export default function AccountInfoSection() {
  const user = useAuthStore((s) => s.user);
  const refreshUser = useAuthStore((s) => s.refreshUser);

  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleEdit = () => {
    setFirstName(user?.firstName || '');
    setLastName(user?.lastName || '');
    setPhone(user?.phoneNumber || '');
    setError(null);
    setEditing(true);
  };

  const handleCancel = () => {
    setError(null);
    setEditing(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
      });
      await refreshUser();
      setEditing(false);
    } catch (e) {
      setError(e.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-white border border-cream-border rounded-lg p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-lg text-ink">Account info</h2>
        {!editing && (
          <button type="button" onClick={handleEdit} className="text-sm text-ink-soft hover:text-ink">
            Edit
          </button>
        )}
      </div>

      {error && (
        <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded px-4 py-3 mb-4">
          {error}
        </p>
      )}

      {editing ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1">First name</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="input-field"
                disabled={saving}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Last name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="input-field"
                disabled={saving}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field"
              disabled={saving}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Email</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="input-field opacity-60 cursor-not-allowed"
            />
            <p className="text-xs text-ink-soft mt-1">Email can't be changed.</p>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button type="button" onClick={handleCancel} disabled={saving} className="btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm">
          <div>
            <dt className="text-ink-soft text-xs uppercase tracking-wider">First name</dt>
            <dd className="text-ink">{user?.firstName || '—'}</dd>
          </div>
          <div>
            <dt className="text-ink-soft text-xs uppercase tracking-wider">Last name</dt>
            <dd className="text-ink">{user?.lastName || '—'}</dd>
          </div>
          <div>
            <dt className="text-ink-soft text-xs uppercase tracking-wider">Phone</dt>
            <dd className="text-ink">{user?.phoneNumber || '—'}</dd>
          </div>
          <div>
            <dt className="text-ink-soft text-xs uppercase tracking-wider">Email</dt>
            <dd className="text-ink">{user?.email || '—'}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
