import { useState } from 'react';

export default function AddressCard({
  address,
  onEdit,
  onDelete,
  onSetDefault,
  busy,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleDelete = async () => {
    await onDelete();
    setConfirmingDelete(false);
  };

  return (
    <div className={`bg-white border rounded-lg p-5 ${
      address.isDefault ? 'border-teal' : 'border-cream-border'
    }`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          {address.label && (
            <span className="text-xs uppercase tracking-wider text-ink-soft font-medium">
              {address.label}
            </span>
          )}
          {address.isDefault && (
            <span className="inline-flex items-center px-2 py-0.5 bg-teal text-white text-xs font-semibold rounded">
              DEFAULT
            </span>
          )}
        </div>
      </div>

      <div className="text-sm text-ink space-y-1 mb-4">
        <p className="font-medium">{address.recipientName} <span className="text-ink-soft mx-1">·</span> {address.phone}</p>
        <p>{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ''}</p>
        <p>{address.city}, {address.province} {address.zipCode}</p>
        <p className="text-ink-soft">{address.country}</p>
      </div>

      {confirmingDelete ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            className="text-sm bg-danger hover:bg-danger/80 text-white px-3 py-1.5 rounded transition-colors disabled:opacity-50"
          >
            {busy ? 'Deleting…' : 'Yes, delete'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(false)}
            disabled={busy}
            className="text-sm text-ink-soft hover:text-ink px-3 py-1.5"
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3 text-sm">
          <button
            type="button"
            onClick={onEdit}
            disabled={busy}
            className="text-ink-soft hover:text-ink"
          >
            Edit
          </button>
          {!address.isDefault && (
            <button
              type="button"
              onClick={onSetDefault}
              disabled={busy}
              className="text-ink-soft hover:text-ink"
            >
              Set as default
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            disabled={busy}
            className="text-danger hover:text-danger/80 ml-auto"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
