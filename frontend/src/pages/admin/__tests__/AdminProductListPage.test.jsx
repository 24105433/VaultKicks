import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AdminProductsPage from '../AdminProductsPage.jsx';
import * as adminApi from '../../../api/admin.js';

vi.mock('../../../api/admin.js', () => ({
  listAdminProducts: vi.fn(),
  deactivateAdminProduct: vi.fn(),
}));

const UPDATED = '2026-01-15T12:00:00Z';

function buildFixture() {
  return [
    {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      brand: 'Nike',
      model: 'Air Jordan 1 Retro High OG',
      description: 'Heritage basketball silhouette.',
      condition: 'NEW',
      verificationStatus: 'AUTHENTIC_VERIFIED',
      active: true,
      createdAt: UPDATED,
      updatedAt: UPDATED,
      sku: 'NK-AJ1-ROOT',
      colorway: 'Chicago',
      basePrice: 10500,
      sizeVariants: [{ id: 'v1', sizeLabel: '9', availableStock: 2, active: true }],
      images: [],
      colorways: [
        { id: 'c1', sku: 'NK-AJ1-CHI', name: 'Chicago', basePrice: 10500, active: true, sizeVariants: [], images: [] },
        { id: 'c2', sku: 'NK-AJ1-BRED', name: 'Bred', basePrice: 9999, active: true, sizeVariants: [], images: [] },
      ],
    },
    {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      brand: 'Adidas',
      model: 'Samba OG',
      description: 'Indoor soccer classic.',
      condition: 'NEW',
      verificationStatus: 'AUTHENTIC_VERIFIED',
      active: true,
      createdAt: UPDATED,
      updatedAt: UPDATED,
      sku: 'AD-SAMBA',
      colorway: 'Black',
      basePrice: 7500,
      sizeVariants: [{ id: 'v2', sizeLabel: '8', availableStock: 1, active: true }],
      images: [],
      colorways: [
        { id: 'c3', sku: 'AD-SAMBA-BLK', name: 'Black', basePrice: 7500, active: true, sizeVariants: [], images: [] },
      ],
    },
    {
      id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      brand: 'New Balance',
      model: '574 Core',
      description: 'Entry-level lifestyle runner.',
      condition: 'LIKE_NEW',
      verificationStatus: 'PENDING',
      active: true,
      createdAt: UPDATED,
      updatedAt: UPDATED,
      sku: 'NB-574',
      colorway: 'Grey',
      basePrice: 5000,
      sizeVariants: [{ id: 'v3', sizeLabel: '10', availableStock: 0, active: true }],
      images: [],
      colorways: [
        { id: 'c4', sku: 'NB-574-GRY', name: 'Grey', basePrice: 5000, active: true, sizeVariants: [], images: [] },
      ],
    },
  ];
}

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminProductsPage />
    </MemoryRouter>
  );
}

describe('AdminProductsPage search (F11)', () => {
  beforeEach(() => {
    vi.mocked(adminApi.listAdminProducts).mockResolvedValue({
      content: buildFixture(),
      totalPages: 1,
      totalElements: 3,
      size: 500,
      number: 0,
    });
  });

  it('renders the search input above the product list', async () => {
    renderPage();
    const heading = screen.getByRole('heading', { name: 'Products' });
    const input = await screen.findByPlaceholderText(/Search by brand, model, SKU, or colorway/i);
    expect(heading.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /^edit$/i })).toHaveLength(3);
    });
    const firstProductTitle = screen.getByText('Nike Air Jordan 1 Retro High OG');
    expect(input.compareDocumentPosition(firstProductTitle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('typing "Jordan" filters to products whose brand or model contains Jordan (case-insensitive)', async () => {
    const user = userEvent.setup();
    renderPage();
    const input = await screen.findByPlaceholderText(/Search by brand, model, SKU, or colorway/i);
    await waitFor(() => expect(screen.getByText('Adidas Samba OG')).toBeInTheDocument());
    await user.type(input, 'Jordan');
    await waitFor(() => {
      expect(screen.getByText('Nike Air Jordan 1 Retro High OG')).toBeInTheDocument();
      expect(screen.queryByText('Adidas Samba OG')).not.toBeInTheDocument();
      expect(screen.queryByText('New Balance 574 Core')).not.toBeInTheDocument();
    });
  });

  it('typing a colorway SKU substring like "BRED" filters to products with that colorway', async () => {
    const user = userEvent.setup();
    renderPage();
    const input = await screen.findByPlaceholderText(/Search by brand, model, SKU, or colorway/i);
    await waitFor(() => expect(screen.getAllByRole('button', { name: /^edit$/i })).toHaveLength(3));
    await user.type(input, 'BRED');
    await waitFor(() => {
      expect(screen.getByText('Nike Air Jordan 1 Retro High OG')).toBeInTheDocument();
      expect(screen.queryByText('Adidas Samba OG')).not.toBeInTheDocument();
    });
  });

  it('clearing the input restores the full list', async () => {
    const user = userEvent.setup();
    renderPage();
    const input = await screen.findByPlaceholderText(/Search by brand, model, SKU, or colorway/i);
    await waitFor(() => expect(screen.getAllByRole('button', { name: /^edit$/i })).toHaveLength(3));
    await user.type(input, 'Jordan');
    await waitFor(() => expect(screen.queryByText('Adidas Samba OG')).not.toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /clear search/i }));
    expect(input).toHaveValue('');
    await waitFor(() => {
      expect(screen.getByText('Adidas Samba OG')).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: /^edit$/i })).toHaveLength(3);
    });
  });

  it('searching for a string that matches nothing shows the empty-state message', async () => {
    const user = userEvent.setup();
    renderPage();
    const input = await screen.findByPlaceholderText(/Search by brand, model, SKU, or colorway/i);
    await waitFor(() => expect(screen.getAllByRole('button', { name: /^edit$/i })).toHaveLength(3));
    await user.type(input, 'ZZZZZZ');
    await waitFor(() => {
      expect(screen.getByText(/No products match 'ZZZZZZ'\. Try a different search\./)).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /^edit$/i })).not.toBeInTheDocument();
  });
});
