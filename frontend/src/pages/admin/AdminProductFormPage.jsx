import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useProductStore } from '../../stores/productStore.js';
import { BRANDS, SIZE_OPTIONS } from '../../utils/productHelpers.js';
import { Button } from '../../components/ui/Button.jsx';

const CONDITIONS = [
  { value: 'BRAND_NEW', label: 'Brand New' },
  { value: 'USED_LIKE_NEW', label: 'Like New' },
  { value: 'USED_GOOD', label: 'Good' },
];

const ph = (slug) =>
  `https://placehold.co/600x600/1C1C1C/E8FF00?text=${encodeURIComponent(slug)}`;

function variantsFromProduct(productId, existing) {
  const map = new Map(existing.map((v) => [v.sizeLabel, v]));
  return SIZE_OPTIONS.map((sizeLabel) => {
    const v = map.get(sizeLabel);
    if (v) return { ...v };
    return {
      id: `sv-${productId}-${sizeLabel.replace(/\s/g, '')}`,
      sizeLabel,
      stockOnHand: 0,
      priceOverride: null,
      available: false,
    };
  });
}

export function AdminProductFormPage() {
  const { productId } = useParams();
  const isNew = !productId;
  const navigate = useNavigate();
  const getProductById = useProductStore((s) => s.getProductById);
  const addProduct = useProductStore((s) => s.addProduct);
  const updateProduct = useProductStore((s) => s.updateProduct);

  const [sizeRows, setSizeRows] = useState([]);
  const [imageUrls, setImageUrls] = useState(['']);

  const existing = !isNew ? getProductById(productId) : null;

  const newIdRef = useRef(`prod-${Date.now()}`);
  const defaultPid = productId || newIdRef.current;

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      sku: '',
      brand: 'Nike',
      model: '',
      colorway: '',
      condition: 'BRAND_NEW',
      description: '',
      basePrice: 10000,
    },
  });

  useEffect(() => {
    if (existing) {
      reset({
        sku: existing.sku,
        brand: existing.brand,
        model: existing.model,
        colorway: existing.colorway,
        condition: existing.condition,
        description: existing.description,
        basePrice: existing.basePrice,
      });
      setSizeRows(variantsFromProduct(existing.id, existing.sizeVariants));
      setImageUrls(
        existing.images.length
          ? existing.images.map((i) => i.imageUrl)
          : ['']
      );
      return;
    }
    if (isNew) {
      const pid = defaultPid;
      setSizeRows(variantsFromProduct(pid, []));
      setImageUrls([ph('NEW+PRODUCT')]);
      reset({
        sku: `VK-${Date.now().toString(36).toUpperCase()}`,
        brand: 'Nike',
        model: '',
        colorway: '',
        condition: 'BRAND_NEW',
        description: '',
        basePrice: 10000,
      });
    }
  }, [existing?.id, isNew, defaultPid, reset]);

  const updateRow = (idx, field, value) => {
    setSizeRows((rows) => {
      const next = [...rows];
      const r = { ...next[idx] };
      if (field === 'stockOnHand') {
        r.stockOnHand = Math.max(0, Number(value) || 0);
        r.available = r.stockOnHand > 0;
      }
      if (field === 'priceOverride') {
        const n = value === '' ? null : Number(value);
        r.priceOverride = n;
      }
      next[idx] = r;
      return next;
    });
  };

  const onSave = handleSubmit((data) => {
    const pid = existing?.id || `prod-${Date.now()}`;
    const imgs = imageUrls
      .map((u) => u.trim())
      .filter(Boolean)
      .map((imageUrl, i) => ({
        id: `img-${pid}-${i}`,
        imageUrl,
        sortOrder: i,
      }));
    if (!imgs.length) {
      imgs.push({
        id: `img-${pid}-0`,
        imageUrl: ph(data.model || 'VAULT'),
        sortOrder: 0,
      });
    }

    const product = {
      id: pid,
      sku: data.sku,
      brand: data.brand,
      model: data.model,
      colorway: data.colorway,
      condition: data.condition,
      description: data.description,
      basePrice: Number(data.basePrice),
      verificationStatus: existing?.verificationStatus || 'PENDING_VERIFICATION',
      active: existing?.active ?? true,
      images: imgs,
      sizeVariants: sizeRows.map((r) => ({
        id: r.id.startsWith('sv-') ? r.id : `sv-${pid}-${r.sizeLabel.replace(/\s/g, '')}`,
        sizeLabel: r.sizeLabel,
        stockOnHand: r.stockOnHand,
        priceOverride: r.priceOverride,
        available: r.stockOnHand > 0,
      })),
      reviews: existing?.reviews || [],
      createdAt: existing?.createdAt || new Date().toISOString(),
      rejectionReason: existing?.rejectionReason,
    };

    if (existing) {
      updateProduct(pid, product);
    } else {
      addProduct(product);
    }
    navigate('/admin/inventory');
  });

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-4xl tracking-wide text-vault-text">
        {isNew ? 'New product' : 'Edit product'}
      </h1>
      <p className="mt-1 text-sm text-vault-text-secondary">
        SKU hint: auto-filled on new listings — adjust as needed.
      </p>

      <form onSubmit={onSave} className="mt-8 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs text-vault-muted">Brand</label>
            <select
              {...register('brand', { required: true })}
              className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
            >
              {BRANDS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-vault-muted">SKU</label>
            <input
              {...register('sku', { required: true })}
              className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>
        <div>
          <label className="text-xs text-vault-muted">Model</label>
          <input
            {...register('model', { required: true })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-vault-muted">Colorway</label>
          <input
            {...register('colorway', { required: true })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-vault-muted">Condition</label>
          <select
            {...register('condition', { required: true })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
          >
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-vault-muted">Base price (PHP)</label>
          <input
            type="number"
            {...register('basePrice', { required: true, min: 0 })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="text-xs text-vault-muted">Description</label>
          <textarea
            rows={4}
            {...register('description', { required: true })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
          />
        </div>

        <div>
          <h2 className="font-display text-xl tracking-wide">Size variants</h2>
          <div className="mt-3 max-h-80 overflow-auto rounded-xl border border-vault-border">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="sticky top-0 bg-vault-bg-secondary text-vault-muted">
                <tr>
                  <th className="p-2">Size</th>
                  <th className="p-2">Stock</th>
                  <th className="p-2">Price override (optional)</th>
                </tr>
              </thead>
              <tbody>
                {sizeRows.map((row, idx) => (
                  <tr key={row.sizeLabel} className="border-t border-vault-border">
                    <td className="p-2 font-mono">{row.sizeLabel}</td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={0}
                        value={row.stockOnHand}
                        onChange={(e) =>
                          updateRow(idx, 'stockOnHand', e.target.value)
                        }
                        className="w-20 rounded border border-vault-border bg-vault-bg px-2 py-1"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={0}
                        placeholder="—"
                        value={row.priceOverride ?? ''}
                        onChange={(e) =>
                          updateRow(idx, 'priceOverride', e.target.value)
                        }
                        className="w-28 rounded border border-vault-border bg-vault-bg px-2 py-1 font-mono"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h2 className="font-display text-xl tracking-wide">Image URLs</h2>
          <div className="mt-3 space-y-2">
            {imageUrls.map((url, i) => (
              <div key={i} className="flex gap-2">
                <input
                  value={url}
                  onChange={(e) => {
                    const next = [...imageUrls];
                    next[i] = e.target.value;
                    setImageUrls(next);
                  }}
                  className="flex-1 rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
                  placeholder="https://…"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setImageUrls(imageUrls.filter((_, j) => j !== i))}
                >
                  Remove
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="ghost"
              onClick={() => setImageUrls([...imageUrls, ''])}
            >
              + Add image URL
            </Button>
          </div>
        </div>

        <div className="flex gap-2">
          <Button type="submit">Save Product</Button>
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
