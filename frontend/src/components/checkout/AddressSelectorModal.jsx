import { useEffect, useState } from 'react';
import * as addressesApi from '../../api/addresses.js';
import Modal from '../Modal.jsx';
import AddressForm from '../profile/AddressForm.jsx';

/**
 * Modal for picking a shipping address during checkout.
 *
 * Props:
 *   open
 *   onClose
 *   currentSelectedId
 *   onSelect(address) - called when user picks an address (auto-closes)
 *
 * Renders all addresses as clickable cards. Has "+ Add new address" link
 * that opens a stacked AddressForm modal. After successful add, the new
 * address is auto-selected and both modals close.
 */
export default function AddressSelectorModal({ open, onClose, currentSelectedId, onSelect }) {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await addressesApi.listAddresses();
      setAddresses(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  const handleSelect = (address) => {
    onSelect(address);
  };

  const handleAddSubmit = async (payload) => {
    setSubmitting(true);
    try {
      const newAddress = await addressesApi.createAddress(payload);
      setAddOpen(false);
      onSelect(newAddress);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Modal
        open={open && !addOpen}
        onClose={onClose}
        title="Choose shipping address"
        maxWidth="max-w-2xl"
      >
        {loading ? (
          <p className="text-sm text-neutral-400">Loading addresses…</p>
        ) : (
          <div className="space-y-3">
            {addresses.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => handleSelect(a)}
                className={`w-full text-left p-4 border rounded-lg transition-colors ${
                  a.id === currentSelectedId
                    ? 'border-white bg-neutral-800'
                    : 'border-neutral-800 hover:border-neutral-600'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  {a.label && (
                    <span className="text-xs uppercase tracking-wider text-neutral-400 font-medium">
                      {a.label}
                    </span>
                  )}
                  {a.isDefault && (
                    <span className="inline-flex items-center px-2 py-0.5 bg-white text-black text-xs font-semibold rounded">
                      DEFAULT
                    </span>
                  )}
                </div>
                <p className="font-medium text-sm">
                  {a.recipientName} · {a.phone}
                </p>
                <p className="text-sm text-neutral-300">
                  {a.addressLine1}
                  {a.addressLine2 ? `, ${a.addressLine2}` : ''}
                </p>
                <p className="text-sm text-neutral-300">
                  {a.city}, {a.province} {a.zipCode} · {a.country}
                </p>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="w-full text-center p-4 border border-dashed border-neutral-700 hover:border-neutral-500 rounded-lg text-neutral-400 hover:text-white transition-colors"
            >
              + Add new address
            </button>
          </div>
        )}
      </Modal>

      <Modal
        open={addOpen}
        onClose={() => !submitting && setAddOpen(false)}
        title="Add address"
        maxWidth="max-w-2xl"
      >
        <AddressForm
          submitting={submitting}
          onSubmit={handleAddSubmit}
          onCancel={() => setAddOpen(false)}
        />
      </Modal>
    </>
  );
}
