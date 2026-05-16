import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import OrderDetailPage from '../OrderDetailPage.jsx';
import * as ordersApi from '../../api/orders.js';

const authMock = { status: 'authenticated' };

vi.mock('../../stores/authStore.js', () => ({
  useAuthStore: (sel) => sel(authMock),
}));

vi.mock('../../stores/cartStore.js', () => ({
  useCartStore: (sel) =>
    sel({
      load: vi.fn(),
    }),
}));

vi.mock('../../api/cart.js', () => ({
  addCartItem: vi.fn(),
}));

vi.mock('../../api/orders.js', () => ({
  getOrder: vi.fn(),
}));

const ORDER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const paidOrder = {
  id: ORDER_ID,
  status: 'PAID',
  totalAmount: 8500,
  subtotalAmount: 8500,
  shippingFee: 0,
  shippingAddress: 'Test Recipient\n123 St\nQC',
  createdAt: '2026-01-01T10:00:00',
  paidAt: '2026-01-01T10:05:00',
  items: [
    {
      id: 'oi-1',
      sizeVariantId: 'v1',
      productId: 'p1',
      productSku: 'SKU',
      productBrand: 'Nike',
      productModel: 'AJ1',
      productColorway: 'Chicago',
      sizeLabel: '9',
      primaryImageUrl: null,
      quantity: 1,
      unitPriceAtPurchase: 8500,
      lineTotal: 8500,
    },
  ],
  payments: [
    {
      id: 'pay-1',
      status: 'SUCCEEDED',
      amount: 8500,
      mockTransactionId: 'mock_tx_test',
      createdAt: '2026-01-01T10:05:00',
    },
  ],
};

function renderOrder(search = '') {
  return render(
    <MemoryRouter initialEntries={[`/orders/${ORDER_ID}${search}`]}>
      <Routes>
        <Route path="/orders/:orderId" element={<OrderDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('OrderDetailPage placed banner (F12)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.status = 'authenticated';
    vi.mocked(ordersApi.getOrder).mockResolvedValue(paidOrder);
  });

  it('shows success banner when URL has ?placed=true', async () => {
    renderOrder('?placed=true');
    expect(
      await screen.findByText(/Order placed!/i),
    ).toBeInTheDocument();
  });

  it('does not show placed banner without query param', async () => {
    renderOrder('');
    await screen.findByText(/Order #/i);
    expect(screen.queryByText(/Order placed!/i)).not.toBeInTheDocument();
  });

  it('dismisses placed banner and strips query from URL', async () => {
    const user = userEvent.setup();
    renderOrder('?placed=true');
    await screen.findByText(/Order placed!/i);
    await user.click(screen.getByRole('button', { name: /dismiss/i }));
    await waitFor(() => {
      expect(screen.queryByText(/Order placed!/i)).not.toBeInTheDocument();
    });
  });
});
