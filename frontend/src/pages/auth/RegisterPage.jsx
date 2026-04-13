import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../stores/authStore.js';
import { Button } from '../../components/ui/Button.jsx';

export function RegisterPage() {
  const navigate = useNavigate();
  const registerUser = useAuthStore((s) => s.register);
  const {
    register: formRegister,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      phone: '',
    },
  });

  const pwd = watch('password');

  const onSubmit = handleSubmit((data) => {
    registerUser({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: data.password,
      phone: data.phone,
    });
    navigate('/', { replace: true });
  });

  return (
    <div className="mx-auto max-w-md px-4 py-16 md:px-6">
      <h1 className="font-display text-4xl tracking-wide text-vault-text">Register</h1>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-vault-muted">First name</label>
            <input
              {...formRegister('firstName', { required: 'Required' })}
              className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
            />
            {errors.firstName && (
              <p className="mt-1 text-xs text-vault-danger">{errors.firstName.message}</p>
            )}
          </div>
          <div>
            <label className="text-xs text-vault-muted">Last name</label>
            <input
              {...formRegister('lastName', { required: 'Required' })}
              className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-xs text-vault-muted">Email</label>
          <input
            type="email"
            {...formRegister('email', { required: 'Required' })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-vault-muted">Password</label>
          <input
            type="password"
            {...formRegister('password', { required: 'Required', minLength: 6 })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-vault-muted">Confirm password</label>
          <input
            type="password"
            {...formRegister('confirmPassword', {
              required: 'Required',
              validate: (v) => v === pwd || 'Passwords do not match',
            })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-vault-danger">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>
        <div>
          <label className="text-xs text-vault-muted">Phone</label>
          <input
            {...formRegister('phone', { required: 'Required' })}
            className="mt-1 w-full rounded border border-vault-border bg-vault-card px-3 py-2 text-sm"
          />
        </div>
        <Button type="submit" className="w-full">
          Create account
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-vault-text-secondary">
        Already have an account?{' '}
        <Link to="/login" className="text-vault-accent hover:underline">
          Login
        </Link>
      </p>
    </div>
  );
}
