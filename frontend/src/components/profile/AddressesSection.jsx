import { useEffect, useState } from 'react';
import * as addressesApi from '../../api/addresses.js';
import AddressCard from './AddressCard.jsx';
import AddressForm from './AddressForm.jsx';
import Modal from '../Modal.jsx';

export default function AddressesSection() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await addressesApi.listAddresses();
      setAddresses(list);
    } catch (e) {
      setError(e.message || 'Could not load addresses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (address) => {
    setEditing(address);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setModalOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (editing) {
        await addressesApi.updateAddress(editing.id, payload);
      } else {
        await addressesApi.createAddress(payload);
      }
      await load();
      setModalOpen(false);
      setEditing(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    try {
      await addressesApi.deleteAddress(id);
      await load();
    } catch (e) {
      setError(e.message || 'Could not delete address');
    } finally {
      setBusyId(null);
    }
  };

  const handleSetDefault = async (id) => {
    setBusyId(id);
    try {
      await addressesApi.setDefaultAddress(id);
      await load();
    } catch (e) {
      setError(e.message || 'Could not set default');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section id="saved-addresses" className="bg-white border border-cream-border rounded-lg p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-lg text-ink">Saved addresses</h2>
        {addresses.length > 0 && (
          <button type="button" onClick={openCreate} className="btn-primary !px-3 !py-1.5 text-sm">
            Add address
          </button>
        )}
      </div>

      {error && (
        <p className="text-sm text-danger bg-danger-soft border border-danger/30 rounded px-4 py-3 mb-4">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-ink-soft">Loading addresses…</p>
      ) : addresses.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-ink-soft mb-4">No saved addresses yet.</p>
          <button type="button" onClick={openCreate} className="btn-primary">
            Add address
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {addresses.map((a) => (
            <AddressCard
              key={a.id}
              address={a}
              busy={busyId === a.id}
              onEdit={() => openEdit(a)}
              onDelete={() => handleDelete(a.id)}
              onSetDefault={() => handleSetDefault(a.id)}
            />
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit address' : 'Add address'}
        maxWidth="max-w-2xl"
      >
        <AddressForm
          key={editing?.id ?? 'new'}
          initial={editing}
          submitting={submitting}
          onSubmit={handleSubmit}
          onCancel={closeModal}
        />
      </Modal>
    </section>
  );
}
