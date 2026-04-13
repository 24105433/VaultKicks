import { useForm } from 'react-hook-form';
import { Button } from '../../components/ui/Button.jsx';
import { toast } from '../../stores/toastStore.js';
import { delay } from '../../utils/delay.js';

export function SupportPage() {
  const { register, handleSubmit, reset } = useForm({
    defaultValues: { subject: '', message: '' },
  });

  const onSubmit = handleSubmit(async () => {
    await delay(400);
    toast('Message received. Our team will reply within 24h (demo).', 'success');
    reset();
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <h1 className="font-display text-4xl tracking-wide text-vault-text">Support</h1>
      <p className="mt-2 text-sm text-vault-text-secondary">
        Questions about orders, returns, or authenticity? Send us a note.
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-xl border border-vault-border bg-vault-card p-6">
        <div>
          <label className="text-xs text-vault-muted">Subject</label>
          <input
            {...register('subject', { required: true })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-vault-muted">Message</label>
          <textarea
            {...register('message', { required: true })}
            rows={5}
            className="mt-1 w-full rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm"
          />
        </div>
        <Button type="submit">Send</Button>
      </form>
    </div>
  );
}
