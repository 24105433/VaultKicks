import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import ProductDetailPage from '../ProductDetailPage.jsx';
import { getProduct } from '../../api/catalog.js';
import { formatPeso } from '../../utils/formatters.js';

vi.mock('../../api/catalog.js', () => ({
  getProduct: vi.fn(),
}));

const authStoreState = { status: 'unauthenticated' };
vi.mock('../../stores/authStore.js', () => ({
  useAuthStore: vi.fn((selector) => selector(authStoreState)),
}));

const mockAdd = vi.fn();
const cartStoreState = { loading: false, add: mockAdd };
vi.mock('../../stores/cartStore.js', () => ({
  useCartStore: vi.fn((selector) => selector(cartStoreState)),
}));

const PRODUCT_ID = 'aaaaaaaa-bbbb-4ccc-dddd-eeeeeeeeeeee';

const VARIANT_CHI_9 = 'bbbbbbbb-bbbb-4ccc-dddd-eeeeeeeeeeee';
const VARIANT_BRED_9 = 'cccccccc-cccc-4ccc-dddd-eeeeeeeeeeee';

function buildTwoColorwayProduct() {
  return {
    id: PRODUCT_ID,
    sku: 'NK-AJ1-CHI',
    brand: 'Nike',
    model: 'Air Jordan 1 Retro High OG',
    colorway: 'Chicago',
    description: 'Classic high-top.',
    condition: 'NEW',
    basePrice: 10500,
    imageUrls: ['https://example.com/chi-1.jpg'],
    sizeVariants: [
      {
        id: VARIANT_CHI_9,
        sizeLabel: '9',
        availableStock: 2,
        effectivePrice: 10500,
      },
    ],
    colorways: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        sku: 'NK-AJ1-CHI',
        name: 'Chicago',
        basePrice: 10500,
        imageUrls: ['https://example.com/chi-thumb.jpg', 'https://example.com/chi-2.jpg'],
        sizeVariants: [
          {
            id: VARIANT_CHI_9,
            sizeLabel: '9',
            availableStock: 2,
            effectivePrice: 10500,
          },
        ],
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        sku: 'NK-AJ1-BRED',
        name: 'Bred',
        basePrice: 8999,
        imageUrls: ['https://example.com/bred-thumb.jpg'],
        sizeVariants: [
          {
            id: VARIANT_BRED_9,
            sizeLabel: '9',
            availableStock: 1,
            effectivePrice: 8999,
          },
        ],
      },
    ],
  };
}

function buildSingleColorwayProduct() {
  const p = buildTwoColorwayProduct();
  return {
    ...p,
    colorways: [p.colorways[0]],
  };
}

function buildCartAddResponse(sizeVariantId) {
  return {
    id: 'cart-1',
    items: [
      {
        id: 'line-1',
        sizeVariantId,
        quantity: 1,
        lineTotal: 10500,
        productBrand: 'Nike',
        productModel: 'Air Jordan 1 Retro High OG',
        productColorway: 'Chicago',
        sizeLabel: '9',
      },
    ],
    totalItemCount: 1,
    totalPrice: 10500,
  };
}

function CheckoutStub() {
  const { search } = useLocation();
  return <div data-testid="checkout-stub" data-search={search}>Checkout</div>;
}

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/checkout" element={<CheckoutStub />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProductDetailPage colorways', () => {
  beforeEach(() => {
    vi.mocked(getProduct).mockReset();
    authStoreState.status = 'unauthenticated';
    cartStoreState.loading = false;
    mockAdd.mockReset();
  });

  it('renders the colorway picker when a product has 2+ active colorways', async () => {
    vi.mocked(getProduct).mockResolvedValue(buildTwoColorwayProduct());
    renderAt(`/products/${PRODUCT_ID}`);
    await waitFor(() => expect(getProduct).toHaveBeenCalledWith(PRODUCT_ID));
    expect(await screen.findByTestId('colorway-picker')).toBeInTheDocument();
  });

  it('hides the picker when only 1 active colorway exists', async () => {
    vi.mocked(getProduct).mockResolvedValue(buildSingleColorwayProduct());
    renderAt(`/products/${PRODUCT_ID}`);
    await waitFor(() => expect(screen.getByTestId('product-detail-sku')).toHaveTextContent('NK-AJ1-CHI'));
    expect(screen.queryByTestId('colorway-picker')).not.toBeInTheDocument();
  });

  it('clicking a colorway thumbnail updates the displayed price and SKU', async () => {
    const user = userEvent.setup();
    vi.mocked(getProduct).mockResolvedValue(buildTwoColorwayProduct());
    renderAt(`/products/${PRODUCT_ID}`);
    await screen.findByTestId('colorway-picker');

    expect(screen.getByTestId('product-detail-sku')).toHaveTextContent('NK-AJ1-CHI');
    expect(screen.getByText(formatPeso(10500))).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Bred' }));

    await waitFor(() => {
      expect(screen.getByTestId('product-detail-sku')).toHaveTextContent('NK-AJ1-BRED');
    });
    expect(screen.getByText(formatPeso(8999))).toBeInTheDocument();
  });

  it('initial render respects ?colorway=<sku> from the URL', async () => {
    vi.mocked(getProduct).mockResolvedValue(buildTwoColorwayProduct());
    renderAt(`/products/${PRODUCT_ID}?colorway=NK-AJ1-BRED`);
    await waitFor(() => {
      expect(screen.getByTestId('product-detail-sku')).toHaveTextContent('NK-AJ1-BRED');
    });
    const bredButton = screen.getByRole('button', { name: 'Bred' });
    expect(bredButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('initial render falls back to the first active colorway when the URL has no colorway param or an invalid one', async () => {
    vi.mocked(getProduct).mockResolvedValue(buildTwoColorwayProduct());

    const { unmount } = renderAt(`/products/${PRODUCT_ID}`);
    await waitFor(() => {
      expect(screen.getByTestId('product-detail-sku')).toHaveTextContent('NK-AJ1-CHI');
    });
    unmount();

    renderAt(`/products/${PRODUCT_ID}?colorway=NONSENSE`);
    await waitFor(() => {
      expect(screen.getByTestId('product-detail-sku')).toHaveTextContent('NK-AJ1-CHI');
    });
  });
});

describe('ProductDetailPage add to cart and Buy Now (F12.1)', () => {
  beforeEach(() => {
    vi.mocked(getProduct).mockReset();
    authStoreState.status = 'authenticated';
    cartStoreState.loading = false;
    mockAdd.mockReset();
    mockAdd.mockResolvedValue(buildCartAddResponse(VARIANT_CHI_9));
  });

  it('renders both Add to Cart and Buy Now when in stock', async () => {
    vi.mocked(getProduct).mockResolvedValue(buildSingleColorwayProduct());
    renderAt(`/products/${PRODUCT_ID}`);
    await screen.findByTestId('product-detail-sku');
    expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buy Now' })).toBeInTheDocument();
  });

  it('disables both buttons when no size is selected', async () => {
    vi.mocked(getProduct).mockResolvedValue(buildSingleColorwayProduct());
    renderAt(`/products/${PRODUCT_ID}`);
    await screen.findByTestId('product-detail-sku');
    expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Buy Now' })).toBeDisabled();
  });

  it('Add to Cart calls add API, shows banner, and does not navigate to checkout', async () => {
    const user = userEvent.setup();
    vi.mocked(getProduct).mockResolvedValue(buildSingleColorwayProduct());
    renderAt(`/products/${PRODUCT_ID}`);
    await screen.findByTestId('product-detail-sku');

    await user.click(screen.getByRole('button', { name: '9' }));
    await user.click(screen.getByRole('button', { name: 'Add to Cart' }));

    await waitFor(() => {
      expect(mockAdd).toHaveBeenCalledWith(VARIANT_CHI_9, 1);
    });
    expect(await screen.findByTestId('added-to-cart-banner')).toBeInTheDocument();
    expect(screen.getByText('Added to cart')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View cart' })).toHaveAttribute('href', '/cart');
    expect(screen.queryByTestId('checkout-stub')).not.toBeInTheDocument();
  });

  it('Buy Now calls add API, navigates to express checkout URL with variantId, and does not show added banner', async () => {
    const user = userEvent.setup();
    vi.mocked(getProduct).mockResolvedValue(buildSingleColorwayProduct());
    renderAt(`/products/${PRODUCT_ID}`);
    await screen.findByTestId('product-detail-sku');

    await user.click(screen.getByRole('button', { name: '9' }));
    await user.click(screen.getByRole('button', { name: 'Buy Now' }));

    await waitFor(() => {
      expect(mockAdd).toHaveBeenCalledWith(VARIANT_CHI_9, 1);
    });
    const stub = await screen.findByTestId('checkout-stub');
    expect(stub).toHaveAttribute(
      'data-search',
      `?mode=buynow&variantId=${VARIANT_CHI_9}`,
    );
    expect(screen.queryByTestId('added-to-cart-banner')).not.toBeInTheDocument();
  });
});
