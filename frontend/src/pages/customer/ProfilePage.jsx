import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../stores/authStore.js';
import { Button } from '../../components/ui/Button.jsx';
import { formatDate } from '../../utils/formatters.js';
import { toast } from '../../stores/toastStore.js';

export function ProfilePage() {
  const { currentUser, updateProfile } = useAuthStore();
  const { register, handleSubmit } = useForm({
    defaultValues: {
      firstName: currentUser?.firstName || '',
      lastName: currentUser?.lastName || '',
      phone: currentUser?.phone || '',
    },
  });

  const onSave = handleSubmit((data) => {
    updateProfile(data);
    toast('Profile updated.', 'success');
  });

  const initials =
    `${currentUser?.firstName?.[0] || ''}${currentUser?.lastName?.[0] || ''}`.toUpperCase() ||
    '?';

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <h1 className="font-display text-4xl tracking-wide text-vault-text">Profile</h1>
      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <div className="rounded-xl border border-vault-border bg-vault-card p-6">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-vault-accent text-2xl font-bold text-vault-bg">
            {initials}
          </div>
          <p className="mt-4 text-lg font-semibold text-vault-text">
            {currentUser?.firstName} {currentUser?.lastName}
          </p>
          <p className="text-sm text-vault-text-secondary">{currentUser?.email}</p>
          <p className="mt-2 text-xs text-vault-muted">
            Member since {formatDate(currentUser?.createdAt)}
          </p>
        </div>
        <form
          onSubmit={onSave}
          className="space-y-4 rounded-xl border border-vault-border bg-vault-card p-6"
        >
          <div>
            <label className="text-xs text-vault-muted">First name</label>
            <input
              {...register('firstName', { required: true })}
              className="mt-1 w-full rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-vault-muted">Last name</label>
            <input
              {...register('lastName', { required: true })}
              className="mt-1 w-full rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-vault-muted">Phone</label>
            <input
              {...register('phone', { required: true })}
              className="mt-1 w-full rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm"
            />
          </div>
          <Button type="submit">Save Changes</Button>
        </form>
      </div>
    </div>
  );
}
