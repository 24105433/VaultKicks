import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../stores/authStore.js';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';

export function AddressBookPage() {
  const { currentUser, addAddress, updateAddress, deleteAddress } = useAuthStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      label: '',
      recipientName: '',
      phone: '',
      street: '',
      barangay: '',
      city: '',
      province: '',
      zipCode: '',
      isDefault: false,
    },
  });

  const openNew = () => {
    setEditingId(null);
    reset({
      label: '',
      recipientName: '',
      phone: '',
      street: '',
      barangay: '',
      city: '',
      province: '',
      zipCode: '',
      isDefault: false,
    });
    setModalOpen(true);
  };

  const openEdit = (a) => {
    setEditingId(a.id);
    reset(a);
    setModalOpen(true);
  };

  const onSubmit = handleSubmit((data) => {
    if (editingId) {
      updateAddress(editingId, data);
    } else {
      addAddress(data);
    }
    setModalOpen(false);
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl tracking-wide text-vault-text">
          Address book
        </h1>
        <Button type="button" onClick={openNew}>
          Add New Address
        </Button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {currentUser?.addresses?.map((a) => (
          <div
            key={a.id}
            className="rounded-xl border border-vault-border bg-vault-card p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-semibold">{a.label}</span>
              {a.isDefault && (
                <span className="rounded-full bg-vault-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase text-vault-accent">
                  Default
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-vault-text-secondary">
              {a.recipientName} · {a.phone}
              <br />
              {a.street}, {a.barangay}
              <br />
              {a.city}, {a.province} {a.zipCode}
            </p>
            <div className="mt-4 flex gap-2">
              <Button type="button" variant="secondary" onClick={() => openEdit(a)}>
                Edit
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="text-vault-danger"
                onClick={() => deleteAddress(a.id)}
              >
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit address' : 'New address'}
      >
        <form onSubmit={onSubmit} className="space-y-3">
          {[
            ['label', 'Label'],
            ['recipientName', 'Recipient name'],
            ['phone', 'Phone'],
            ['street', 'Street'],
            ['barangay', 'Barangay'],
            ['city', 'City'],
            ['province', 'Province'],
            ['zipCode', 'ZIP code'],
          ].map(([name, ph]) => (
            <input
              key={name}
              {...register(name, { required: true })}
              placeholder={ph}
              className="w-full rounded border border-vault-border bg-vault-bg px-3 py-2 text-sm"
            />
          ))}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register('isDefault')} />
            Default address
          </label>
          <div className="flex gap-2 pt-2">
            <Button type="submit">Save</Button>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
