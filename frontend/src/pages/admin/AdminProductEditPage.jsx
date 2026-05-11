import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getAdminProduct } from '../../api/admin.js';
import AdminProductStatusPill from '../../components/admin/AdminProductStatusPill.jsx';
import VerificationActions from '../../components/admin/VerificationActions.jsx';
import ProductBasicForm from '../../components/admin/ProductBasicForm.jsx';
import SizeVariantSection from '../../components/admin/SizeVariantSection.jsx';
import ProductImagesSection from '../../components/admin/ProductImagesSection.jsx';
import ColorwayTabs from '../../components/admin/ColorwayTabs.jsx';
import AddColorwayModal from '../../components/admin/AddColorwayModal.jsx';
import EditColorwayModal from '../../components/admin/EditColorwayModal.jsx';

export default function AdminProductEditPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const reloadProduct = () => {
    return getAdminProduct(id).then(setProduct);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getAdminProduct(id)
      .then((p) => {
        if (cancelled) return;
        setProduct(p);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [id]);

  const colorways = product?.colorways ?? [];

  const selectedColorwayId = useMemo(() => {
    const param = searchParams.get('colorway');
    if (!colorways.length) return null;
    if (param && colorways.some((c) => c.id === param)) return param;
    return colorways[0].id;
  }, [colorways, searchParams]);

  useEffect(() => {
    if (!product || !selectedColorwayId) return;
    if (searchParams.get('colorway') !== selectedColorwayId) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('colorway', selectedColorwayId);
        return next;
      }, { replace: true });
    }
  }, [product, selectedColorwayId, searchParams, setSearchParams]);

  const selectedColorway = useMemo(
    () => colorways.find((c) => c.id === selectedColorwayId),
    [colorways, selectedColorwayId],
  );

  const handleProductUpdated = (updatedProduct) => {
    setProduct(updatedProduct);
  };

  const handleSelectColorway = (cwId) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('colorway', cwId);
      return next;
    });
  };

  const handleColorwayCreated = async (created) => {
    await reloadProduct();
    handleSelectColorway(created.id);
  };

  if (loading) return <p className="text-ink-soft">Loading product…</p>;

  if (error) {
    if (error.status === 404) {
      return (
        <div className="py-16 text-center">
          <h1 className="text-2xl font-bold mb-2">Product not found</h1>
          <Link to="/admin/products" className="btn-secondary">Back to products</Link>
        </div>
      );
    }
    return (
      <div className="bg-danger-soft border border-danger/30 rounded-md p-6">
        <p className="font-semibold text-danger">Error loading product</p>
        <p className="text-sm text-danger mt-1">
          {error.status} {error.errorCode}: {error.message}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <Link to="/admin/products" className="text-sm text-ink-soft hover:text-ink inline-block">
        ← Back to products
      </Link>

      <div>
        <div className="flex flex-wrap items-center gap-3 mb-2">
          {selectedColorway && (
            <p className="text-xs uppercase tracking-wider text-ink-soft font-mono">{selectedColorway.sku}</p>
          )}
          <AdminProductStatusPill status={product.verificationStatus} />
          {!product.active && (
            <span className="inline-flex items-center px-2 py-0.5 bg-cream-dark border border-cream-border rounded text-xs text-ink-soft">
              Deactivated
            </span>
          )}
        </div>
        <h1 className="text-3xl font-bold">{product.brand} {product.model}</h1>
        {selectedColorway && (
          <p className="text-ink-soft">{selectedColorway.name}</p>
        )}
      </div>

      <VerificationActions product={product} onUpdated={handleProductUpdated} />

      <ProductBasicForm product={product} onUpdated={handleProductUpdated} />

      <ColorwayTabs
        colorways={colorways}
        selectedId={selectedColorwayId}
        onSelect={handleSelectColorway}
        onAddNew={() => setAddOpen(true)}
        onEditColorway={() => setEditOpen(true)}
      />

      <SizeVariantSection
        productId={product.id}
        colorwayId={selectedColorwayId}
        variants={selectedColorway?.sizeVariants}
        onUpdated={handleProductUpdated}
      />

      <ProductImagesSection
        productId={product.id}
        colorwayId={selectedColorwayId}
        images={selectedColorway?.images}
        onUpdated={handleProductUpdated}
      />

      <AddColorwayModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        productId={product.id}
        onCreated={handleColorwayCreated}
      />

      <EditColorwayModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        productId={product.id}
        colorway={selectedColorway}
        onSaved={reloadProduct}
      />
    </div>
  );
}
