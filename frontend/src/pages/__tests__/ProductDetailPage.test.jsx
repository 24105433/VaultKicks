import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProductDetailPage from '../ProductDetailPage.jsx';
import { getProduct } from '../../api/catalog.js';
import { formatPeso } from '../../utils/formatters.js';

vi.mock('../../api/catalog.js', () => ({
  getProduct: vi.fn(),
}));

vi.mock('../../stores/authStore.js', () => ({
  useAuthStore: vi.fn((selector) =>
    selector({
      status: 'unauthenticated',
    })
  ),
}));

vi.mock('../../stores/cartStore.js', () => ({
  useCartStore: vi.fn((selector) =>
    selector({
      loading: false,
      add: vi.fn(),
    })
  ),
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

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/products/:id" element={<ProductDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProductDetailPage colorways', () => {
  beforeEach(() => {
    vi.mocked(getProduct).mockReset();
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
