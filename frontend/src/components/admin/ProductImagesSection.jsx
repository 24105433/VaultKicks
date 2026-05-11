import { useState } from 'react';
import { addImage, removeImage } from '../../api/admin.js';

export default function ProductImagesSection({ productId, colorwayId, images, onUpdated }) {
  const sorted = (images || []).slice().sort((a, b) => a.sortOrder - b.sortOrder);

  if (!colorwayId) {
    return (
      <div className="bg-white border border-cream-border rounded-lg p-6">
        <h2 className="font-semibold text-lg mb-1">Images</h2>
        <p className="text-sm text-ink-soft">Select a colorway to manage images.</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-cream-border rounded-lg p-6">
      <h2 className="font-semibold text-lg mb-1">Images</h2>
      <p className="text-sm text-ink-soft mb-5">
        Paste image URLs (any HTTPS URL). The first image is shown as the primary in the catalog.
      </p>

      {sorted.length === 0 ? (
        <p className="text-sm text-ink-soft mb-6">No images yet.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-6">
          {sorted.map((image) => (
            <ImageThumbnail
              key={image.id}
              productId={productId}
              colorwayId={colorwayId}
              image={image}
              onUpdated={onUpdated}
            />
          ))}
        </div>
      )}

      <AddImageForm productId={productId} colorwayId={colorwayId} onUpdated={onUpdated} />
    </div>
  );
}

function ImageThumbnail({ productId, colorwayId, image, onUpdated }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      const updated = await removeImage(productId, colorwayId, image.id);
      onUpdated(updated);
    } catch (e) {
      setError(e.message || 'Could not delete');
      setDeleting(false);
    }
  };

  return (
    <div className="relative bg-cream-dark border border-cream-border rounded overflow-hidden">
      <img
        src={image.imageUrl}
        alt=""
        className="aspect-square w-full object-cover"
        onError={(e) => { e.currentTarget.style.opacity = '0.3'; }}
      />
      <div className="px-2 py-1.5 text-xs text-ink-soft border-t border-cream-border">
        Order: {image.sortOrder}
      </div>
      {confirmingDelete ? (
        <div className="absolute inset-0 bg-ink/90 flex flex-col items-center justify-center gap-2 p-2">
          <p className="text-xs text-white text-center">Delete this image?</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="bg-danger hover:bg-danger/90 text-white px-2 py-1 rounded text-xs"
            >
              {deleting ? '…' : 'Yes'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              disabled={deleting}
              className="text-white/80 hover:text-white px-2 py-1 text-xs"
            >
              Cancel
            </button>
          </div>
          {error && <p className="text-xs text-danger text-center">{error}</p>}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmingDelete(true)}
          className="absolute top-1 right-1 w-6 h-6 inline-flex items-center justify-center bg-ink/70 hover:bg-ink/90 text-white text-xs rounded"
          aria-label="Delete image"
        >
          ×
        </button>
      )}
    </div>
  );
}

function AddImageForm({ productId, colorwayId, onUpdated }) {
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const url = imageUrl.trim();
    if (!url) {
      setError('Image URL is required');
      return;
    }
    if (!/^https?:\/\//i.test(url)) {
      setError('URL must start with http:// or https://');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await addImage(productId, colorwayId, { imageUrl: url });
      onUpdated(updated);
      setImageUrl('');
    } catch (e) {
      setError(e.message || 'Could not add image');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-cream-dark border border-dashed border-cream-border rounded p-4">
      <label className="block text-sm font-medium mb-2">+ Add image by URL</label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="url"
          value={imageUrl}
          onChange={(e) => {
            setImageUrl(e.target.value);
            setError(null);
          }}
          disabled={submitting}
          maxLength={500}
          placeholder="https://placehold.co/600x400?text=Sneaker"
          className="input-field !py-1.5 text-sm flex-1"
        />
        <button
          type="submit"
          disabled={submitting}
          className="btn-secondary !px-3 !py-1.5 text-sm"
        >
          {submitting ? 'Adding…' : 'Add image'}
        </button>
      </div>
      {error && (
        <p className="text-sm text-danger mt-2">{error}</p>
      )}
    </form>
  );
}
