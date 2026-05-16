/**
 * Documentation maintenance rule — project convention (F11):
 *
 * **Rule:** Any future change to customer-facing behavior — payment flow, shipping policy,
 * account requirements, order statuses, supported regions, supported product categories —
 * **must** update `HowItWorksPage.jsx` in the same commit. The page is the customer-visible
 * source of truth and must not drift from implementation. Reviewers should reject PRs that
 * change behavior without a matching doc edit.
 */

export default function HowItWorksPage() {
  const h2 = 'text-2xl font-semibold text-ink mt-10 mb-3';
  const p = 'text-ink-soft leading-relaxed';

  return (
    <div className="max-w-3xl mx-auto py-8">
      <h1 className="text-3xl font-bold text-ink mb-2">How VaultKicks works</h1>
      <p className={`${p} mb-6`}>
        This page explains what you can do as a buyer on VaultKicks — our University of San
        Carlos capstone sneaker shop demo.
      </p>

      <h2 className={h2}>Browsing and discovery</h2>
      <p className={p}>
        You can browse the catalog, open product pages, search, and filter without creating an
        account. The <strong className="text-ink">Authentic Verified</strong> badge means an
        admin has reviewed the listing and marked it verified for sale in this demo system.
      </p>

      <h2 className={h2}>Creating an account</h2>
      <p className={p}>
        You need an account before you can add items to your cart. After you register,
        you&apos;ll receive a welcome email confirming your VaultKicks account (when email is
        enabled on the server).
      </p>

      <h2 className={h2}>Adding to cart and checkout</h2>
      <p className={p}>
        Pick your size, add to cart, then continue to checkout. When you start checkout, we place
        a <strong className="text-ink">15-minute reservation</strong> on the sizes in your order so
        nobody else can buy them while you finish paying. If you don&apos;t pay in time, the
        reservation expires and those units become available again.
      </p>

      <h2 className={h2}>Payment</h2>
      <p className={p}>
        VaultKicks uses a <strong className="text-ink">mock payment</strong> service for the capstone
        demo. <strong className="text-ink">No real money changes hands.</strong> When mock payment
        succeeds, your order moves to paid and we send an order confirmation email (when email is
        enabled).
      </p>

      <h2 className={h2}>Shipping and delivery areas</h2>
      <p className={p}>
        Shipping is intentionally simple and <strong className="text-ink">limited to Cebu Province,
        Philippines</strong> — this is a school project, not a nationwide courier integration.
      </p>
      <ul className={`${p} list-disc pl-6 space-y-2 mt-3`}>
        <li>
          <strong className="text-ink">Free shipping</strong> to: Cebu City, Mandaue City,
          Lapu-Lapu City, Talisay City, Minglanilla, and Consolacion.
        </li>
        <li>
          <strong className="text-ink">₱100 flat shipping</strong> for other addresses within
          Cebu Province.
        </li>
        <li>
          <strong className="text-ink">Free shipping</strong> on orders of{' '}
          <strong className="text-ink">₱5,000 or more</strong>, everywhere we ship within Cebu
          (this overrides the flat rate where it would apply).
        </li>
        <li>
          We <strong className="text-ink">do not accept orders outside Cebu Province</strong> in this
          build — choose a Cebu delivery address or add one in your profile.
        </li>
        <li>
          For the supported cities above, we describe <strong className="text-ink">same-day
          delivery</strong> in the product copy: the model assumes a small local area and a single
          handoff step, not a full logistics network.
        </li>
      </ul>

      <h2 className={h2}>Order tracking and history</h2>
      <p className={p}>
        Sign in and open <strong className="text-ink">Orders</strong> (<code className="text-sm">/orders</code>)
        to see every order and its status (e.g. Pending Payment, Paid). Today, orders move to paid
        after successful mock payment; admin shipment tracking (courier, tracking number) is planned
        for a post-MVP phase.
      </p>

      <h2 className={h2}>Returns and support</h2>
      <p className={p}>
        Returns and full customer support flows are out of scope for the capstone. For demo
        questions, use <strong className="text-ink">Contact Us</strong> in the footer — it opens an
        email to the project owner.
      </p>

      <p className="text-xs text-ink-faint mt-12">Last updated: May 2026</p>
    </div>
  );
}
