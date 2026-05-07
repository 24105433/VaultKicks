import { Link, useParams } from 'react-router-dom';

export default function AdminProductEditPage() {
  const { id } = useParams();
  return (
    <div>
      <Link to="/admin/products" className="text-sm text-neutral-400 hover:text-white mb-4 inline-block">
        ← Back to products
      </Link>
      <h1 className="text-3xl font-bold mb-2">Edit product</h1>
      <p className="text-sm text-neutral-500 mb-8">Product ID: <span className="font-mono">{id}</span></p>

      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-8 text-center">
        <p className="text-neutral-300 mb-2">Edit page coming in F7b.</p>
        <p className="text-sm text-neutral-500">
          Will include: edit fields, verify/reject actions, size variant management, image management.
        </p>
      </div>
    </div>
  );
}
