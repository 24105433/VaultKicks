import { api } from './client.js';

/**
 * GET /api/catalog/products
 * Returns a paginated Spring Page<ProductSummaryResponse>.
 */
export function getProducts({ page = 0, size = 20, q, sort, brand, minPrice, maxPrice } = {}) {
  const query = { page, size };
  if (q) query.q = q;
  if (sort) query.sort = sort;
  if (brand) query.brand = brand;
  if (minPrice !== undefined && minPrice !== null && minPrice !== '') query.minPrice = minPrice;
  if (maxPrice !== undefined && maxPrice !== null && maxPrice !== '') query.maxPrice = maxPrice;
  return api.get('/catalog/products', { query });
}

/**
 * GET /api/catalog/products/{id}
 * Returns ProductDetailResponse with sizeVariants + images.
 */
export function getProduct(id) {
  return api.get(`/catalog/products/${id}`);
}
