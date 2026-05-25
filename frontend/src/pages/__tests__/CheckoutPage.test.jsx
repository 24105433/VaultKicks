import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CheckoutPage from '../CheckoutPage.jsx';
import * as addressesApi from '../../api/addresses.js';
import * as checkoutApi from '../../api/checkout.js';
import { ApiError } from '../../api/client.js';

const navigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigate,
  };
});

const cartMock = {
  loaded: true,
  loading: false,
  items: [],
  totalItemCount: 0,
  totalPrice: 0,
  load: vi.fn().mockResolvedValue({}),
};

const authMock = { status: 'authenticated' };

vi.mock('../../stores/authStore.js', () => ({
  useAuthStore: (sel) => sel(authMock),
}));

vi.mock('../../stores/cartStore.js', () => ({
  useCartStore: (sel) => sel(cartMock),
}));

vi.mock('../../api/addresses.js', () => ({
  listAddresses: vi.fn(),
}));

vi.mock('../../api/checkout.js', () => ({
  initiateCheckout: vi.fn(),
  payOrder: vi.fn(),
  quoteShipping: vi.fn(),
}));

vi.mock('../../api/orders.js', () => ({
  getOrder: vi.fn(),
}));

const ORDER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const VARIANT_MAIN = 'variant-aj1';
const VARIANT_EXPRESS = 'express-v1';

function renderCheckout(initialPath = '/checkout') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/orders/:orderId" element={<div>Order page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

async function fillCreditCardPayment(user) {
  await user.click(screen.getByRole('button', { name: 'Credit Card' }));
  await user.type(screen.getByLabelText(/card number/i), '4111111111111111');
  await user.type(screen.getByLabelText(/cardholder name/i), 'Test User');
  await user.type(screen.getByLabelText(/^Expiry$/i), '1228');
  await user.type(screen.getByLabelText(/^CVV$/i), '123');
}

async function setupCheckoutAddresses() {
  vi.mocked(addressesApi.listAddresses).mockResolvedValue([
    {
      id: 'addr-1',
      recipientName: 'A',
      phone: '1',
      addressLine1: '1 St',
      addressLine2: null,
      city: 'QC',
      province: 'Cebu',
      zipCode: '1100',
      country: 'PH',
      isDefault: true,
    },
  ]);
}

describe('CheckoutPage (F12)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.status = 'authenticated';
    cartMock.loaded = true;
    cartMock.loading = false;
    cartMock.items = [
      {
        id: 'line-1',
        sizeVariantId: VARIANT_MAIN,
        productId: 'p1',
        productBrand: 'Nike',
        productModel: 'Air Jordan 1',
        productColorway: 'Chicago',
        sizeLabel: '9',
        quantity: 1,
        unitPrice: 10500,
        lineTotal: 10500,
        availableStock: 3,
        stillPurchasable: true,
        primaryImageUrl: null,
      },
    ];
    cartMock.totalItemCount = 1;
    cartMock.totalPrice = 10500;
    vi.mocked(checkoutApi.quoteShipping).mockImplementation(async () => {
      const sub = cartMock.totalPrice;
      return {
        subtotal: sub,
        shippingFee: 0,
        total: sub,
        tier: 'FLAT_RATE',
        city: 'Test City',
      };
    });
  });

  it('renders order summary from cart items', async () => {
    vi.mocked(addressesApi.listAddresses).mockResolvedValue([
      {
        id: 'addr-1',
        recipientName: 'A',
        phone: '1',
        addressLine1: '1 St',
        addressLine2: null,
        city: 'QC',
        province: 'Cebu',
        zipCode: '1100',
        country: 'PH',
        isDefault: true,
      },
    ]);
    renderCheckout();
    expect(await screen.findByText('Air Jordan 1')).toBeInTheDocument();
    expect(screen.getByText(/Chicago/)).toBeInTheDocument();
  });

  it('regular checkout shows all cart items when multiple lines exist (no mode param)', async () => {
    vi.mocked(addressesApi.listAddresses).mockResolvedValue([
      {
        id: 'addr-1',
        recipientName: 'A',
        phone: '1',
        addressLine1: '1 St',
        addressLine2: null,
        city: 'QC',
        province: 'Cebu',
        zipCode: '1100',
        country: 'PH',
        isDefault: true,
      },
    ]);
    cartMock.items = [
      {
        id: 'line-1',
        sizeVariantId: 'v-a',
        productId: 'p1',
        productBrand: 'Nike',
        productModel: 'Alpha Shoe',
        productColorway: 'Red',
        sizeLabel: '8',
        quantity: 1,
        unitPrice: 5000,
        lineTotal: 5000,
        availableStock: 3,
        stillPurchasable: true,
        primaryImageUrl: null,
      },
      {
        id: 'line-2',
        sizeVariantId: 'v-b',
        productId: 'p2',
        productBrand: 'Puma',
        productModel: 'Beta Shoe',
        productColorway: 'Blue',
        sizeLabel: '10',
        quantity: 1,
        unitPrice: 6000,
        lineTotal: 6000,
        availableStock: 3,
        stillPurchasable: true,
        primaryImageUrl: null,
      },
    ];
    cartMock.totalPrice = 11000;
    renderCheckout('/checkout');
    expect(await screen.findByText('Alpha Shoe')).toBeInTheDocument();
    expect(screen.getByText('Beta Shoe')).toBeInTheDocument();
  });

  it('pre-selects default address when user has two addresses', async () => {
    vi.mocked(addressesApi.listAddresses).mockResolvedValue([
      {
        id: 'addr-a',
        recipientName: 'Second',
        phone: '2',
        addressLine1: '2 St',
        addressLine2: null,
        city: 'MNL',
        province: 'Cebu',
        zipCode: '1000',
        country: 'PH',
        isDefault: false,
      },
      {
        id: 'addr-b',
        recipientName: 'Default Person',
        phone: '1',
        addressLine1: '1 St',
        addressLine2: null,
        city: 'QC',
        province: 'Cebu',
        zipCode: '1100',
        country: 'PH',
        isDefault: true,
      },
    ]);
    renderCheckout();
    await screen.findByText('Default Person');
    expect(screen.getByRole('radio', { name: /Default Person/i })).toBeChecked();
  });

  it('shows add-address message and hides Place Order when user has no addresses', async () => {
    vi.mocked(addressesApi.listAddresses).mockResolvedValue([]);
    renderCheckout();
    expect(await screen.findByText(/Add a shipping address before checking out/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /place order/i })).not.toBeInTheDocument();
  });

  it('navigates to order detail with ?placed=true after successful initiate and pay', async () => {
    const user = userEvent.setup();
    vi.mocked(addressesApi.listAddresses).mockResolvedValue([
      {
        id: 'addr-1',
        recipientName: 'A',
        phone: '1',
        addressLine1: '1 St',
        addressLine2: null,
        city: 'QC',
        province: 'Cebu',
        zipCode: '1100',
        country: 'PH',
        isDefault: true,
      },
    ]);
    vi.mocked(checkoutApi.initiateCheckout).mockResolvedValue({
      orderId: ORDER_ID,
      status: 'PENDING_PAYMENT',
      totalAmount: 10500,
      reservationExpiresAt: '2026-01-01T12:00:00',
      idempotencyKey: 'ik',
    });
    vi.mocked(checkoutApi.payOrder).mockResolvedValue({
      orderId: ORDER_ID,
      orderStatus: 'PAID',
      paymentStatus: 'AUTHORIZED',
      mockTransactionId: 'tx-1',
      errorCode: null,
      amount: 10500,
      paidAt: '2026-01-01T12:01:00',
    });
    renderCheckout();
    await screen.findByRole('button', { name: /place order/i });
    await fillCreditCardPayment(user);
    await user.click(screen.getByRole('button', { name: /place order/i }));
    await waitFor(() => {
      expect(navigate).toHaveBeenCalledWith(`/orders/${ORDER_ID}?placed=true`, { replace: false });
    });
    expect(checkoutApi.initiateCheckout).toHaveBeenCalledWith({ addressId: 'addr-1' });
    expect(checkoutApi.payOrder).toHaveBeenCalledWith(ORDER_ID, 'CREDIT_CARD');
  });

  it('buy-now mode shows only the line matching variantId in the URL', async () => {
    vi.mocked(addressesApi.listAddresses).mockResolvedValue([
      {
        id: 'addr-1',
        recipientName: 'A',
        phone: '1',
        addressLine1: '1 St',
        addressLine2: null,
        city: 'QC',
        province: 'Cebu',
        zipCode: '1100',
        country: 'PH',
        isDefault: true,
      },
    ]);
    cartMock.items = [
      {
        id: 'line-1',
        sizeVariantId: VARIANT_MAIN,
        productId: 'p1',
        productBrand: 'Nike',
        productModel: 'Cart Only Shoe',
        productColorway: 'Red',
        sizeLabel: '8',
        quantity: 1,
        unitPrice: 9999,
        lineTotal: 9999,
        availableStock: 3,
        stillPurchasable: true,
        primaryImageUrl: null,
      },
      {
        id: 'line-2',
        sizeVariantId: VARIANT_EXPRESS,
        productId: 'p2',
        productBrand: 'Adidas',
        productModel: 'Express Model Only',
        productColorway: 'Slate',
        sizeLabel: '11',
        quantity: 1,
        unitPrice: 7777,
        lineTotal: 7777,
        availableStock: 3,
        stillPurchasable: true,
        primaryImageUrl: null,
      },
    ];
    cartMock.totalPrice = cartMock.items.reduce((s, i) => s + i.lineTotal, 0);
    renderCheckout(`/checkout?mode=buynow&variantId=${VARIANT_EXPRESS}`);
    expect(await screen.findByText('Express Model Only')).toBeInTheDocument();
    expect(screen.queryByText('Cart Only Shoe')).not.toBeInTheDocument();
  });

  it('buy-now mode with missing cart line shows not-found message and no Place Order', async () => {
    vi.mocked(addressesApi.listAddresses).mockResolvedValue([
      {
        id: 'addr-1',
        recipientName: 'A',
        phone: '1',
        addressLine1: '1 St',
        addressLine2: null,
        city: 'QC',
        province: 'Cebu',
        zipCode: '1100',
        country: 'PH',
        isDefault: true,
      },
    ]);
    renderCheckout('/checkout?mode=buynow&variantId=not-in-cart-variant');
    expect(await screen.findByText(/couldn.*t find that item in your cart/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /place order/i })).not.toBeInTheDocument();
  });

  it('buy-now mode hides Edit cart link', async () => {
    vi.mocked(addressesApi.listAddresses).mockResolvedValue([
      {
        id: 'addr-1',
        recipientName: 'A',
        phone: '1',
        addressLine1: '1 St',
        addressLine2: null,
        city: 'QC',
        province: 'Cebu',
        zipCode: '1100',
        country: 'PH',
        isDefault: true,
      },
    ]);
    cartMock.items = [
      {
        id: 'line-2',
        sizeVariantId: VARIANT_EXPRESS,
        productId: 'p2',
        productBrand: 'Adidas',
        productModel: 'Express Model Only',
        productColorway: 'Slate',
        sizeLabel: '11',
        quantity: 1,
        unitPrice: 7777,
        lineTotal: 7777,
        availableStock: 3,
        stillPurchasable: true,
        primaryImageUrl: null,
      },
    ];
    cartMock.totalPrice = 7777;
    renderCheckout(`/checkout?mode=buynow&variantId=${VARIANT_EXPRESS}`);
    await screen.findByText('Express Model Only');
    expect(screen.queryByRole('link', { name: /edit cart/i })).not.toBeInTheDocument();
  });

  it('express initiates with items array from cart line', async () => {
    const user = userEvent.setup();
    vi.mocked(addressesApi.listAddresses).mockResolvedValue([
      {
        id: 'addr-1',
        recipientName: 'A',
        phone: '1',
        addressLine1: '1 St',
        addressLine2: null,
        city: 'QC',
        province: 'Cebu',
        zipCode: '1100',
        country: 'PH',
        isDefault: true,
      },
    ]);
    cartMock.items = [
      {
        id: 'line-2',
        sizeVariantId: VARIANT_EXPRESS,
        productId: 'p2',
        productBrand: 'Adidas',
        productModel: 'Express Model Only',
        productColorway: 'Slate',
        sizeLabel: '11',
        quantity: 2,
        unitPrice: 7777,
        lineTotal: 15554,
        availableStock: 3,
        stillPurchasable: true,
        primaryImageUrl: null,
      },
    ];
    cartMock.totalPrice = 15554;
    vi.mocked(checkoutApi.initiateCheckout).mockResolvedValue({
      orderId: ORDER_ID,
      status: 'PENDING_PAYMENT',
      totalAmount: 15554,
      reservationExpiresAt: '2026-01-01T12:00:00',
      idempotencyKey: 'ik',
    });
    vi.mocked(checkoutApi.payOrder).mockResolvedValue({
      orderId: ORDER_ID,
      orderStatus: 'PAID',
      paymentStatus: 'AUTHORIZED',
      mockTransactionId: 'tx-1',
      errorCode: null,
      amount: 15554,
      paidAt: '2026-01-01T12:01:00',
    });
    renderCheckout(`/checkout?mode=buynow&variantId=${VARIANT_EXPRESS}`);
    await screen.findByRole('button', { name: /place order/i });
    await fillCreditCardPayment(user);
    await user.click(screen.getByRole('button', { name: /place order/i }));
    await waitFor(() => {
      expect(navigate).toHaveBeenCalledWith(`/orders/${ORDER_ID}?placed=true`, { replace: false });
    });
    expect(checkoutApi.initiateCheckout).toHaveBeenCalledWith({
      addressId: 'addr-1',
      items: [{ variantId: VARIANT_EXPRESS, quantity: 2 }],
    });
  });

  it('shows stock banner on 409 INSUFFICIENT_STOCK and does not navigate away', async () => {
    const user = userEvent.setup();
    vi.mocked(addressesApi.listAddresses).mockResolvedValue([
      {
        id: 'addr-1',
        recipientName: 'A',
        phone: '1',
        addressLine1: '1 St',
        addressLine2: null,
        city: 'QC',
        province: 'Cebu',
        zipCode: '1100',
        country: 'PH',
        isDefault: true,
      },
    ]);
    vi.mocked(checkoutApi.initiateCheckout).mockRejectedValue(
      new ApiError({
        status: 409,
        errorCode: 'INSUFFICIENT_STOCK',
        message: 'Insufficient stock',
        raw: { problems: [], path: '/api/checkout/initiate' },
      }),
    );
    renderCheckout();
    await screen.findByRole('button', { name: /place order/i });
    await fillCreditCardPayment(user);
    await user.click(screen.getByRole('button', { name: /place order/i }));
    expect(
      await screen.findByText(/One or more items are no longer in stock/i),
    ).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalledWith(
      expect.stringMatching(/\/orders\/.+\?placed=true/),
      expect.anything(),
    );
  });
});

describe('CheckoutPage payment method (F14)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.status = 'authenticated';
    cartMock.loaded = true;
    cartMock.loading = false;
    cartMock.items = [
      {
        id: 'line-1',
        sizeVariantId: VARIANT_MAIN,
        productId: 'p1',
        productBrand: 'Nike',
        productModel: 'Air Jordan 1',
        productColorway: 'Chicago',
        sizeLabel: '9',
        quantity: 1,
        unitPrice: 10500,
        lineTotal: 10500,
        availableStock: 3,
        stillPurchasable: true,
        primaryImageUrl: null,
      },
    ];
    cartMock.totalItemCount = 1;
    cartMock.totalPrice = 10500;
    vi.mocked(checkoutApi.quoteShipping).mockResolvedValue({
      subtotal: 10500,
      shippingFee: 0,
      total: 10500,
      tier: 'FLAT_RATE',
      city: 'Test City',
    });
  });

  it('renders three payment method options', async () => {
    await setupCheckoutAddresses();
    renderCheckout();
    expect(await screen.findByTestId('payment-method-selector')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Credit Card' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PayMaya' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'GCash' })).toBeInTheDocument();
  });

  it('selecting a method shows its form and sets aria-pressed', async () => {
    const user = userEvent.setup();
    await setupCheckoutAddresses();
    renderCheckout();
    await screen.findByTestId('payment-method-selector');
    const paymayaButton = screen.getByRole('button', { name: 'PayMaya' });
    await user.click(paymayaButton);
    expect(paymayaButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText(/mobile number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^PIN$/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/card number/i)).not.toBeInTheDocument();
  });

  it('keeps Place Order disabled until a method is selected and its form is valid', async () => {
    const user = userEvent.setup();
    await setupCheckoutAddresses();
    renderCheckout();
    const placeOrderButton = await screen.findByRole('button', { name: /place order/i });
    expect(placeOrderButton).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Credit Card' }));
    expect(placeOrderButton).toBeDisabled();

    await fillCreditCardPayment(user);
    await waitFor(() => {
      expect(placeOrderButton).not.toBeDisabled();
    });
  });
});
