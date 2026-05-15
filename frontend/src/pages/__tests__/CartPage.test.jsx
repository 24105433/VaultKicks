import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CartPage from '../CartPage.jsx';

const cartMock = {
  loaded: true,
  loading: false,
  items: [],
  totalItemCount: 0,
  totalPrice: 0,
  updateQuantity: vi.fn(),
  remove: vi.fn(),
  load: vi.fn(),
};

const authMock = { status: 'authenticated' };

vi.mock('../../stores/authStore.js', () => ({
  useAuthStore: (sel) => sel(authMock),
}));

vi.mock('../../stores/cartStore.js', () => ({
  useCartStore: (sel) => sel(cartMock),
}));

function renderCart() {
  return render(
    <MemoryRouter initialEntries={['/cart']}>
      <Routes>
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<div>Checkout destination</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('CartPage checkout (F12)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.status = 'authenticated';
    cartMock.loaded = true;
    cartMock.loading = false;
    cartMock.items = [];
    cartMock.totalItemCount = 0;
    cartMock.totalPrice = 0;
  });

  it('disables Checkout when cart is empty', () => {
    renderCart();
    const btn = screen.getByRole('button', { name: /^checkout$/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('title', 'Your cart is empty');
  });

  it('enables Checkout when cart has one or more items', () => {
    cartMock.items = [
      {
        id: 'item-1',
        productId: 'p1',
        productBrand: 'Nike',
        productModel: 'AJ1',
        productColorway: 'Chicago',
        sizeLabel: '9',
        quantity: 1,
        unitPrice: 10000,
        lineTotal: 10000,
        availableStock: 5,
        stillPurchasable: true,
        primaryImageUrl: null,
      },
    ];
    cartMock.totalItemCount = 1;
    cartMock.totalPrice = 10000;
    renderCart();
    const btn = screen.getByRole('button', { name: /^checkout$/i });
    expect(btn).not.toBeDisabled();
  });

  it('navigates to /checkout when Checkout is clicked with items in cart', async () => {
    const user = userEvent.setup();
    cartMock.items = [
      {
        id: 'item-1',
        productId: 'p1',
        productBrand: 'Nike',
        productModel: 'AJ1',
        productColorway: 'Chicago',
        sizeLabel: '9',
        quantity: 1,
        unitPrice: 10000,
        lineTotal: 10000,
        availableStock: 5,
        stillPurchasable: true,
        primaryImageUrl: null,
      },
    ];
    cartMock.totalItemCount = 1;
    cartMock.totalPrice = 10000;
    renderCart();
    await user.click(screen.getByRole('button', { name: /^checkout$/i }));
    await waitFor(() => {
      expect(screen.getByText('Checkout destination')).toBeInTheDocument();
    });
  });
});
