import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import SupportReportPage from '../SupportReportPage.jsx';
import * as supportApi from '../../api/support.js';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

const authMock = {
  status: 'authenticated',
  user: {
    email: 'customer@vk.com',
    firstName: 'Jane',
    lastName: 'Doe',
    role: 'CUSTOMER',
  },
};

vi.mock('../../stores/authStore.js', () => ({
  useAuthStore: (sel) => sel(authMock),
}));

vi.mock('../../api/support.js', () => ({
  submitProblemReport: vi.fn(),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <SupportReportPage />
    </MemoryRouter>,
  );
}

describe('SupportReportPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.status = 'authenticated';
    vi.mocked(supportApi.submitProblemReport).mockResolvedValue(null);
  });

  it('renders form with all fields', async () => {
    renderPage();
    expect(await screen.findByLabelText(/subject/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    expect(screen.getByText(/Submitting as:/i)).toBeInTheDocument();
    expect(screen.getByText(/Jane Doe/i)).toBeInTheDocument();
  });

  it('disables submit while in-flight', async () => {
    const user = userEvent.setup();
    let resolveSubmit;
    vi.mocked(supportApi.submitProblemReport).mockImplementation(
      () => new Promise((resolve) => { resolveSubmit = resolve; }),
    );

    renderPage();
    await user.type(screen.getByLabelText(/subject/i), 'Broken checkout');
    await user.selectOptions(screen.getByLabelText(/category/i), 'ORDER_ISSUE');
    await user.type(screen.getByLabelText(/description/i), 'Details here.');
    await user.click(screen.getByRole('button', { name: /submit report/i }));

    expect(screen.getByRole('button', { name: /submitting/i })).toBeDisabled();
    resolveSubmit(null);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /thank you/i })).toBeInTheDocument();
    });
  });

  it('shows success modal on 204 response', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText(/subject/i), 'Help');
    await user.selectOptions(screen.getByLabelText(/category/i), 'OTHER');
    await user.type(screen.getByLabelText(/description/i), 'Need assistance.');
    await user.click(screen.getByRole('button', { name: /submit report/i }));

    expect(
      await screen.findByText(/we'll get back to you within 2 business days/i),
    ).toBeInTheDocument();
  });

  it('shows error message on 502', async () => {
    const user = userEvent.setup();
    vi.mocked(supportApi.submitProblemReport).mockRejectedValue({
      status: 502,
      errorCode: 'EMAIL_SEND_FAILED',
      message: 'Could not send your report. Please try again.',
    });

    renderPage();
    await user.type(screen.getByLabelText(/subject/i), 'Help');
    await user.selectOptions(screen.getByLabelText(/category/i), 'PAYMENT_ISSUE');
    await user.type(screen.getByLabelText(/description/i), 'Payment failed.');
    await user.click(screen.getByRole('button', { name: /submit report/i }));

    expect(
      await screen.findByText(/could not send your report/i),
    ).toBeInTheDocument();
  });
});
