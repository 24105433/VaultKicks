import { useEffect, useState } from 'react';
import { createBrand, getBrands } from '../../api/brands.js';
import Modal from '../Modal.jsx';

export default function BrandSelector({ value, onChange, disabled }) {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);

  const loadBrands = async () => {
    try {
      const result = await getBrands();
      setBrands(Array.isArray(result) ? result : []);
    } catch {
      setError('Failed to load brands');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBrands();
  }, []);

  const closeModal = () => {
    setShowAddModal(false);
    setNewBrandName('');
    setError(null);
  };

  const handleSelectChange = (e) => {
    const selectedValue = e.target.value;
    if (selectedValue === '__add_new__') {
      setShowAddModal(true);
      return;
    }
    onChange(selectedValue);
  };

  const handleCreate = async () => {
    setCreating(true);
    setError(null);
    try {
      const created = await createBrand({ name: newBrandName.trim() });
      await loadBrands();
      onChange(created.name);
      closeModal();
    } catch (e) {
      setError(e?.message || 'Failed to create brand');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return <div className="text-sm text-ink-soft">Loading brands...</div>;
  }

  return (
    <>
      <select
        value={value || ''}
        onChange={handleSelectChange}
        disabled={disabled}
        className="input-field"
      >
        <option value="" disabled>Select a brand</option>
        {brands.map((brand) => (
          <option key={brand.id} value={brand.name}>{brand.name}</option>
        ))}
        <option value="__add_new__">+ Add new brand...</option>
      </select>

      <Modal open={showAddModal} onClose={closeModal} title="Add new brand">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Brand name</label>
            <input
              type="text"
              value={newBrandName}
              onChange={(e) => setNewBrandName(e.target.value)}
              maxLength={100}
              className="input-field"
              placeholder="e.g. Reebok"
            />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeModal}
              className="btn-secondary"
              disabled={creating}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreate}
              disabled={creating || !newBrandName.trim()}
              className="btn-primary"
            >
              {creating ? 'Creating...' : 'Create brand'}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
