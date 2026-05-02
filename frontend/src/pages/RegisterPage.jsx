import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';

export default function RegisterPage() {
  const register = useAuthStore((s) => s.register);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phoneNumber: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState(null);

  const update = (field) => (e) => {
    setForm({ ...form, [field]: e.target.value });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setFieldErrors(null);
    setSubmitting(true);
    try {
      await register(form);
      navigate('/', { replace: true });
    } catch (e) {
      setError(e.message || 'Registration failed');
      setFieldErrors(e.fieldErrors || null);
      setSubmitting(false);
    }
  };

  const fieldError = (name) => fieldErrors?.find((f) => f.field === name)?.message;

  return (
    <div className="max-w-md mx-auto py-12">
      <h1 className="text-3xl font-bold mb-2">Create an account</h1>
      <p className="text-neutral-400 mb-8">Start collecting verified kicks.</p>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="firstName" className="block text-sm text-neutral-300 mb-2">
              First name
            </label>
            <input
              id="firstName"
              type="text"
              required
              value={form.firstName}
              onChange={update('firstName')}
              className="input-field"
            />
            {fieldError('firstName') && (
              <p className="text-xs text-red-400 mt-1">{fieldError('firstName')}</p>
            )}
          </div>
          <div>
            <label htmlFor="lastName" className="block text-sm text-neutral-300 mb-2">
              Last name
            </label>
            <input
              id="lastName"
              type="text"
              required
              value={form.lastName}
              onChange={update('lastName')}
              className="input-field"
            />
            {fieldError('lastName') && (
              <p className="text-xs text-red-400 mt-1">{fieldError('lastName')}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="email" className="block text-sm text-neutral-300 mb-2">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={update('email')}
            className="input-field"
          />
          {fieldError('email') && (
            <p className="text-xs text-red-400 mt-1">{fieldError('email')}</p>
          )}
        </div>

        <div>
          <label htmlFor="phoneNumber" className="block text-sm text-neutral-300 mb-2">
            Phone number
          </label>
          <input
            id="phoneNumber"
            type="tel"
            required
            autoComplete="tel"
            value={form.phoneNumber}
            onChange={update('phoneNumber')}
            className="input-field"
            placeholder="09171234567"
          />
          {fieldError('phoneNumber') && (
            <p className="text-xs text-red-400 mt-1">{fieldError('phoneNumber')}</p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm text-neutral-300 mb-2">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="new-password"
            value={form.password}
            onChange={update('password')}
            className="input-field"
            placeholder="Min 8 chars, mix of letters & numbers"
          />
          {fieldError('password') && (
            <p className="text-xs text-red-400 mt-1">{fieldError('password')}</p>
          )}
        </div>

        {error && !fieldErrors && (
          <p className="text-sm text-red-400 bg-red-950 border border-red-900 rounded px-4 py-3">
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="text-sm text-neutral-400 mt-6 text-center">
        Already have an account?{' '}
        <Link to="/login" className="text-white hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
