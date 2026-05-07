import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getAdminProduct } from '../../api/admin.js';
import AdminProductStatusPill from '../../components/admin/AdminProductStatusPill.jsx';
import VerificationActions from '../../components/admin/VerificationActions.jsx';
import ProductBasicForm from '../../components/admin/ProductBasicForm.jsx';
import SizeVariantSection from '../../components/admin/SizeVariantSection.jsx';
import ProductImagesSection from '../../components/admin/ProductImagesSection.jsx';

export default function AdminProductEditPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  // Handler for child components to push updates upward
  const handleProductUpdated = (updatedProduct) => {
    setProduct(updatedProduct);
  };

  if (loading) return <p className="text-neutral-400">Loading product…</p>;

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
      <div className="bg-red-950 border border-red-900 rounded-md p-6">
        <p className="font-semibold text-red-300">Error loading product</p>
        <p className="text-sm text-red-400 mt-1">
          {error.status} {error.errorCode}: {error.message}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <Link to="/admin/products" className="text-sm text-neutral-400 hover:text-white inline-block">
        ← Back to products
      </Link>

      <div>
        <div className="flex flex-wrap items-center gap-3 mb-2">
          <p className="text-xs uppercase tracking-wider text-neutral-500 font-mono">{product.sku}</p>
          <AdminProductStatusPill status={product.verificationStatus} />
          {!product.active && (
            <span className="inline-flex items-center px-2 py-0.5 bg-neutral-800 border border-neutral-700 rounded text-xs text-neutral-400">
              Deactivated
            </span>
          )}
        </div>
        <h1 className="text-3xl font-bold">{product.brand} {product.model}</h1>
        {product.colorway && (
          <p className="text-neutral-400">{product.colorway}</p>
        )}
      </div>

      <VerificationActions product={product} onUpdated={handleProductUpdated} />

      <ProductBasicForm product={product} onUpdated={handleProductUpdated} />

      <SizeVariantSection product={product} onUpdated={handleProductUpdated} />

      <ProductImagesSection product={product} onUpdated={handleProductUpdated} />
    </div>
  );
}
