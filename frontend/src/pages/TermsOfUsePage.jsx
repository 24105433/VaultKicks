export default function TermsOfUsePage() {
  const h2 = 'text-2xl font-semibold text-ink mt-10 mb-3';
  const p = 'text-ink-soft leading-relaxed';

  return (
    <div className="max-w-3xl mx-auto py-8">
      <h1 className="text-3xl font-bold text-ink mb-2">Terms of Use</h1>
      <p className={`${p} mb-6`}>
        Please read these terms before using the VaultKicks demonstration site.
      </p>

      <h2 className={h2}>Academic project disclosure</h2>
      <p className={p}>
        VaultKicks is a <strong className="text-ink">USC Computer Engineering capstone project</strong>.
        It is <strong className="text-ink">not</strong> a commercial service. The application exists for
        academic demonstration, evaluation, and defense purposes only.
      </p>

      <h2 className={h2}>No real transactions</h2>
      <p className={p}>
        Payments are simulated through a mock payment service. <strong className="text-ink">No real
        charges are made.</strong> We do not collect credit card numbers or connect to banks or payment
        processors. Any payment-success message in the user interface refers exclusively to that mock
        service.
      </p>

      <h2 className={h2}>Limited geographic scope</h2>
      <p className={p}>
        The platform only supports delivery within <strong className="text-ink">Cebu Province,
        Philippines</strong>, as described on the How It Works page. Orders cannot be placed for
        addresses outside that scope. Shipping logic is simplified and does not represent real
        warehouse or courier operations.
      </p>

      <h2 className={h2}>Brand and product imagery</h2>
      <p className={p}>
        Sneaker brand names, logos, and product images (e.g. Nike, Adidas, and others) are the
        property of their respective owners. They appear here <strong className="text-ink">solely for
        educational demonstration</strong> of catalog, search, and verification-related features.
        VaultKicks claims no affiliation with or endorsement by any brand shown.
      </p>

      <h2 className={h2}>No real authentication service</h2>
      <p className={p}>
        The <strong className="text-ink">Authentic Verified</strong> badge means an administrator
        user in this capstone system has marked a product as verified. It does{' '}
        <strong className="text-ink">not</strong> constitute a professional sneaker authentication,
        appraisal, or certification service in the real world.
      </p>

      <h2 className={h2}>Data handling</h2>
      <p className={p}>
        User data (such as name, email, hashed password, shipping addresses, and order history) may be
        stored in a MySQL database to demonstrate the system. Deployments for coursework are{' '}
        <strong className="text-ink">not production-hardened</strong>; do not store information you
        would treat as highly sensitive or irreplaceable.
      </p>

      <h2 className={h2}>No warranty</h2>
      <p className={p}>
        The platform is provided <strong className="text-ink">as-is</strong> for academic evaluation.
        There is no service-level agreement, uptime guarantee, or ongoing support obligation.
      </p>

      <h2 className={h2}>Contact</h2>
      <p className={p}>
        For questions about the capstone project, email{' '}
        <a
          href="mailto:24105433@usc.edu.ph"
          className="text-teal hover:text-teal-dark underline"
        >
          24105433@usc.edu.ph
        </a>
        .
      </p>

      <p className="text-xs text-ink-faint mt-12">Last updated: May 2026</p>
    </div>
  );
}
