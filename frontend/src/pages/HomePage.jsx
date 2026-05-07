import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { getProducts } from '../api/catalog.js';
import { formatPeso } from '../utils/formatters.js';

const BRANDS = [
  { name: 'Adidas', slug: 'adidas' },
  { name: 'Asics', slug: 'asics' },
  { name: 'Converse', slug: 'converse' },
  { name: 'Hoka', slug: 'hoka' },
  { name: 'New Balance', slug: 'new-balance' },
  { name: 'Nike', slug: 'nike' },
  { name: 'Puma', slug: 'puma' },
  { name: 'Skechers', slug: 'skechers' },
  { name: 'Vans', slug: 'vans' },
];

export default function HomePage() {
  const authStatus = useAuthStore((s) => s.status);
  const [featured, setFeatured] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setFeaturedLoading(true);
    setFeaturedError(null);
    getProducts({ size: 4, sort: 'updatedAt,desc' })
      .then((response) => {
        if (cancelled) return;
        setFeatured(response.content || []);
        setFeaturedLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setFeaturedError(e);
        setFeaturedLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="bg-[#F5F0E8] -mx-4 lg:-mx-8 -mt-6 -mb-6 min-h-screen">
      {/* Hero */}
      <section className="px-4 lg:px-8 py-12 lg:py-20">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="flex justify-center lg:justify-start">
            <img
              src="/VaultKicks.png"
              alt="VaultKicks"
              className="w-full max-w-[280px] lg:max-w-[400px] h-auto"
            />
          </div>
          <div>
            <h1 className="text-4xl lg:text-6xl font-bold text-[#1A1A1A] leading-tight mb-4">
              Step Into the Elite.
            </h1>
            <p className="text-lg text-[#6B6B6B] mb-8 leading-relaxed">
              Every pair is authenticated by our team — verified secure,
              verified authentic, verified before it reaches you.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/catalog"
                className="inline-flex items-center justify-center bg-[#2C9DAB] hover:bg-[#1F7782] text-white px-6 py-3 rounded-md font-medium transition-colors"
              >
                Browse catalog
              </Link>
              {authStatus !== 'authenticated' && (
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center border-2 border-[#2C9DAB] text-[#2C9DAB] hover:bg-[#2C9DAB] hover:text-white px-6 py-3 rounded-md font-medium transition-colors"
                >
                  Sign up
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Shop by brand */}
      <section className="px-4 lg:px-8 py-16 bg-white border-y border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl lg:text-4xl font-bold text-[#1A1A1A] mb-2">
              Shop by brand
            </h2>
            <p className="text-[#6B6B6B]">
              Browse our verified selection from your favorite makers.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {BRANDS.map((brand) => (
              <BrandCard key={brand.name} brand={brand} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section className="px-4 lg:px-8 py-16">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-3xl lg:text-4xl font-bold text-[#1A1A1A] mb-2">
                Featured drops
              </h2>
              <p className="text-[#6B6B6B]">
                Recently verified pairs from our catalog.
              </p>
            </div>
            <Link
              to="/catalog"
              className="hidden sm:inline-flex items-center text-[#2C9DAB] hover:text-[#1F7782] font-medium"
            >
              View all products →
            </Link>
          </div>

          {featuredLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-lg border border-[#E5DFD3] p-4 animate-pulse"
                >
                  <div className="aspect-square bg-[#F5F0E8] rounded mb-4" />
                  <div className="h-3 bg-[#F5F0E8] rounded w-1/3 mb-2" />
                  <div className="h-4 bg-[#F5F0E8] rounded w-3/4 mb-2" />
                  <div className="h-3 bg-[#F5F0E8] rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : featuredError ? (
            <p className="text-[#6B6B6B]">
              Couldn't load featured products. Browse the full catalog instead.
            </p>
          ) : featured.length === 0 ? (
            <p className="text-[#6B6B6B]">No products available yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {featured.map((product) => (
                <FeaturedCard key={product.id} product={product} />
              ))}
            </div>
          )}

          <div className="sm:hidden text-center mt-8">
            <Link
              to="/catalog"
              className="inline-flex items-center text-[#2C9DAB] hover:text-[#1F7782] font-medium"
            >
              View all products →
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E5DFD3] bg-white py-6 px-4 lg:px-8">
        <div className="max-w-7xl mx-auto text-center space-y-1">
          <p className="text-sm text-[#6B6B6B]">
            VaultKicks · USC Computer Engineering Capstone · 2026
          </p>
          <p className="text-xs text-[#6B6B6B]">
            Brand logos are property of their respective owners. Used for demonstration purposes only.
          </p>
        </div>
      </footer>
    </div>
  );
}

function BrandCard({ brand }) {
  const [imgFailed, setImgFailed] = useState(false);
  return (
    <Link
      to={`/catalog?brand=${encodeURIComponent(brand.name)}`}
      className="bg-white border border-[#E5DFD3] rounded-lg p-6 hover:border-[#2C9DAB] hover:shadow-md transition-all flex items-center justify-center aspect-[2/1] group"
    >
      {imgFailed ? (
        <span className="text-lg font-semibold text-[#1A1A1A]">{brand.name}</span>
      ) : (
        <img
          src={`/brands/${brand.slug}.svg`}
          alt={brand.name}
          onError={() => setImgFailed(true)}
          className="max-h-12 max-w-[140px] w-auto object-contain group-hover:scale-105 transition-transform"
        />
      )}
    </Link>
  );
}

function FeaturedCard({ product }) {
  return (
    <Link
      to={`/products/${product.id}`}
      className="block bg-white rounded-lg border border-[#E5DFD3] hover:border-[#2C9DAB] transition-colors overflow-hidden group"
    >
      <div className="aspect-square bg-[#F5F0E8] overflow-hidden">
        {product.primaryImageUrl ? (
          <img
            src={product.primaryImageUrl}
            alt={`${product.brand} ${product.model}`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#6B6B6B] text-sm">
            No image
          </div>
        )}
      </div>
      <div className="p-4">
        <p className="text-xs uppercase tracking-wider text-[#6B6B6B] mb-1">
          {product.brand}
        </p>
        <p className="font-semibold text-[#1A1A1A] truncate">{product.model}</p>
        {product.colorway && (
          <p className="text-sm text-[#6B6B6B] truncate mb-2">{product.colorway}</p>
        )}
        <p className="font-bold text-[#1A1A1A]">{formatPeso(product.basePrice)}</p>
      </div>
    </Link>
  );
}
