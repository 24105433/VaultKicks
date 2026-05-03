import { useState } from 'react';

const empty = {
  label: '',
  recipientName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  province: '',
  zipCode: '',
  makeDefault: false,
};

function fromAddressResponse(initial) {
  if (!initial) return {};
  return {
    label: initial.label ?? '',
    recipientName: initial.recipientName ?? '',
    phone: initial.phone ?? '',
    addressLine1: initial.addressLine1 ?? '',
    addressLine2: initial.addressLine2 ?? '',
    city: initial.city ?? '',
    province: initial.province ?? '',
    zipCode: initial.zipCode ?? '',
    makeDefault: !!initial.isDefault,
  };
}

export default function AddressForm({ initial, onSubmit, onCancel, submitting }) {
  const [form, setForm] = useState(() => ({ ...empty, ...fromAddressResponse(initial) }));
  const [error, setError] = useState(null);

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await onSubmit({
        label: form.label.trim() || null,
        recipientName: form.recipientName.trim(),
        phone: form.phone.trim(),
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2.trim() || null,
        city: form.city.trim(),
        province: form.province.trim(),
        zipCode: form.zipCode.trim(),
        makeDefault: !!form.makeDefault,
      });
    } catch (err) {
      setError(err.message || 'Could not save address');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="text-sm text-red-400 bg-red-950 border border-red-900 rounded px-4 py-3">
          {error}
        </p>
      )}

      <div>
        <label className="block text-sm font-medium text-neutral-300 mb-1">Label (optional)</label>
        <input
          type="text"
          value={form.label}
          onChange={handleChange('label')}
          placeholder="Home, Office..."
          maxLength={50}
          className="input-field"
          disabled={submitting}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1">Recipient name *</label>
          <input
            type="text"
            value={form.recipientName}
            onChange={handleChange('recipientName')}
            required
            maxLength={150}
            className="input-field"
            disabled={submitting}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1">Phone *</label>
          <input
            type="tel"
            value={form.phone}
            onChange={handleChange('phone')}
            required
            maxLength={30}
            className="input-field"
            disabled={submitting}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-300 mb-1">Address line 1 *</label>
        <input
          type="text"
          value={form.addressLine1}
          onChange={handleChange('addressLine1')}
          required
          maxLength={200}
          placeholder="Street, building, unit"
          className="input-field"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-300 mb-1">Address line 2</label>
        <input
          type="text"
          value={form.addressLine2}
          onChange={handleChange('addressLine2')}
          maxLength={200}
          placeholder="Subdivision, barangay (optional)"
          className="input-field"
          disabled={submitting}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-1">
          <label className="block text-sm font-medium text-neutral-300 mb-1">City *</label>
          <input
            type="text"
            value={form.city}
            onChange={handleChange('city')}
            required
            maxLength={100}
            className="input-field"
            disabled={submitting}
          />
        </div>
        <div className="sm:col-span-1">
          <label className="block text-sm font-medium text-neutral-300 mb-1">Province *</label>
          <input
            type="text"
            value={form.province}
            onChange={handleChange('province')}
            required
            maxLength={100}
            className="input-field"
            disabled={submitting}
          />
        </div>
        <div className="sm:col-span-1">
          <label className="block text-sm font-medium text-neutral-300 mb-1">ZIP *</label>
          <input
            type="text"
            value={form.zipCode}
            onChange={handleChange('zipCode')}
            required
            maxLength={20}
            className="input-field"
            disabled={submitting}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-neutral-300">
        <input
          type="checkbox"
          checked={form.makeDefault}
          onChange={handleChange('makeDefault')}
          disabled={submitting}
        />
        Set as default shipping address
      </label>

      <div className="flex gap-2 pt-2">
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Saving…' : 'Save address'}
        </button>
        <button type="button" onClick={onCancel} disabled={submitting} className="btn-secondary">
          Cancel
        </button>
      </div>
    </form>
  );
}
