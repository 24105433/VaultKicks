import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useProductStore } from '../../stores/productStore.js';
import { ProductCard } from '../../components/product/ProductCard.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { BRANDS } from '../../utils/productHelpers.js';

export function HomePage() {
  const products = useProductStore((s) => s.products);
  const featured = products
    .filter(
      (p) =>
        p.verificationStatus === 'AUTHENTIC_VERIFIED' &&
        p.active
    )
    .slice(0, 6);

  return (
    <div>
      <section className="relative flex min-h-[85vh] flex-col items-center justify-center overflow-hidden px-4 vault-grid-bg vault-noise">
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div className="mb-6 flex justify-center">
              <span className="font-display text-6xl tracking-tight sm:text-7xl md:text-[5rem]">
                <span className="text-vault-accent">VAULT</span>
                <span className="text-vault-text">KICKS</span>
              </span>
            </div>
            <p className="mx-auto max-w-xl text-lg text-vault-text-secondary md:text-xl">
              Every Pair, Authenticity Guaranteed.
            </p>
            <div className="mt-10">
              <Link to="/catalog">
                <Button className="min-w-[200px] px-8 py-3 text-base">Shop Now</Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 md:px-6">
        <h2 className="font-display text-3xl tracking-wide text-vault-text md:text-4xl">
          Featured Drops
        </h2>
        <div className="mt-6 flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
          {featured.map((p) => (
            <div key={p.id} className="w-[240px] shrink-0 sm:w-[260px]">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-vault-border bg-vault-bg-secondary py-14">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <h2 className="font-display text-3xl tracking-wide text-vault-text md:text-4xl">
            Shop by Brand
          </h2>
          <div className="mt-6 flex flex-wrap gap-2">
            {BRANDS.map((b) => (
              <Link
                key={b}
                to={`/catalog?brand=${encodeURIComponent(b)}`}
                className="rounded-full border border-vault-border bg-vault-card px-4 py-2 text-sm font-medium text-vault-text hover:border-vault-accent hover:text-vault-accent transition-colors"
              >
                {b}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 md:px-6">
        <h2 className="font-display text-3xl tracking-wide text-vault-text md:text-4xl">
          Why Vault Kicks
        </h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            {
              t: '100% Verified',
              d: 'Every listing passes our vault authentication before it hits the floor.',
            },
            {
              t: 'Secure Checkout',
              d: 'Encrypted payments and buyer protection on every order.',
            },
            {
              t: 'Easy Returns',
              d: 'Change your mind? Our support team makes returns straightforward.',
            },
          ].map((x) => (
            <div
              key={x.t}
              className="rounded-xl border border-vault-border bg-vault-card p-6"
            >
              <h3 className="font-display text-xl text-vault-accent tracking-wide">{x.t}</h3>
              <p className="mt-2 text-sm text-vault-text-secondary">{x.d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
