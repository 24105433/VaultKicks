export default function ContactPage() {
  const h2 = 'text-2xl font-semibold text-ink mt-10 mb-3';
  const p = 'text-ink-soft leading-relaxed';

  return (
    <div className="max-w-3xl mx-auto py-8">
      <h1 className="text-3xl font-bold text-ink mb-4">Contact Us</h1>
      <p className={p}>
        VaultKicks is a USC Computer Engineering capstone project. For questions about the project, the defense, or
        to report issues with the demo, you can reach the team at the contacts below.
      </p>

      <h2 className={h2}>Project Team</h2>
      <dl className="space-y-4 text-ink-soft leading-relaxed">
        <div>
          <dt className="font-medium text-ink">Marianito Roble</dt>
          <dd className="mt-0.5 select-all">24105433@usc.edu.ph</dd>
        </div>
        <div>
          <dt className="font-medium text-ink">Scarlet Ramirez</dt>
          <dd className="mt-0.5 select-all">22101350@usc.edu.ph</dd>
        </div>
        <div>
          <dt className="font-medium text-ink">Hiroki Nagata</dt>
          <dd className="mt-0.5 select-all">18020910@usc.edu.ph</dd>
        </div>
        <div>
          <dt className="font-medium text-ink">Clark Barcenilla</dt>
          <dd className="mt-0.5 select-all">7403330@usc.edu.ph</dd>
        </div>
      </dl>

      <h2 className={h2}>Department</h2>
      <address className={`${p} not-italic`}>
        Computer Engineering Department
        <br />
        2nd Floor, Lawrence Bunzel Building
        <br />
        University of San Carlos — Talamban Campus
        <br />
        Cebu City, Philippines
      </address>

      <p className="text-sm text-ink-soft italic mt-10">
        This is an academic project. Replies are not guaranteed and there is no service-level agreement.
      </p>
    </div>
  );
}
