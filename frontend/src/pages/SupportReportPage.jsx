import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { submitProblemReport } from '../api/support.js';
import Modal from '../components/Modal.jsx';

const CATEGORIES = [
  { value: 'ORDER_ISSUE', label: 'Order Issue' },
  { value: 'PAYMENT_ISSUE', label: 'Payment Issue' },
  { value: 'ACCOUNT_ISSUE', label: 'Account Issue' },
  { value: 'PRODUCT_ISSUE', label: 'Product Issue' },
  { value: 'OTHER', label: 'Other' },
];

export default function SupportReportPage() {
  const navigate = useNavigate();
  const authStatus = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);

  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [successModalOpen, setSuccessModalOpen] = useState(false);

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      navigate('/login', { replace: true });
    }
  }, [authStatus, navigate]);

  useEffect(() => {
    if (!successModalOpen) return undefined;
    const t = setTimeout(() => navigate('/', { replace: true }), 4000);
    return () => clearTimeout(t);
  }, [successModalOpen, navigate]);

  if (authStatus !== 'authenticated' || !user) {
    return <p className="text-ink-soft">Loading…</p>;
  }

  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!subject.trim() || !category || !description.trim()) {
      setFormError('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      await submitProblemReport({
        subject: subject.trim(),
        category,
        description: description.trim(),
      });
      setSuccessModalOpen(true);
    } catch (err) {
      if (err.status === 502 && err.errorCode === 'EMAIL_SEND_FAILED') {
        setFormError('Could not send your report. Please try again.');
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-ink mb-2">Report a Problem</h1>
      <p className="text-sm text-ink-soft mb-6">
        Tell us what went wrong and we will follow up by email.
      </p>

      <p className="text-sm text-ink-soft mb-6">
        Submitting as:{' '}
        <span className="text-ink font-medium">
          {displayName} &lt;{user.email}&gt;
        </span>
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="subject" className="block text-sm font-medium text-ink mb-1">
            Subject
          </label>
          <input
            id="subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={200}
            required
            className="w-full border border-cream-border rounded-md px-3 py-2 text-ink bg-white focus:outline-none focus:ring-2 focus:ring-teal"
          />
        </div>

        <div>
          <label htmlFor="category" className="block text-sm font-medium text-ink mb-1">
            Category
          </label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
            className="w-full border border-cream-border rounded-md px-3 py-2 text-ink bg-white focus:outline-none focus:ring-2 focus:ring-teal"
          >
            <option value="">Select a category</option>
            {CATEGORIES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-ink mb-1">
            Description
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            required
            rows={6}
            className="w-full border border-cream-border rounded-md px-3 py-2 text-ink bg-white focus:outline-none focus:ring-2 focus:ring-teal resize-y"
          />
          <p className="text-xs text-ink-soft mt-1 text-right">
            {description.length}/2000
          </p>
        </div>

        {formError && (
          <p className="text-sm text-danger">{formError}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary"
        >
          {submitting ? 'Submitting…' : 'Submit report'}
        </button>
      </form>

      <Modal
        open={successModalOpen}
        onClose={() => navigate('/', { replace: true })}
        title="Thank you"
      >
        <p className="text-sm text-ink-soft mb-6">
          We&apos;ll get back to you within 2 business days.
        </p>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => navigate('/', { replace: true })}
            className="btn-primary"
          >
            OK
          </button>
        </div>
      </Modal>
    </div>
  );
}
