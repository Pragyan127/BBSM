import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api.js';

export function useProducts({ category, search, storeId, limit = 24, sort = 'name_asc' } = {}) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const fetch = useCallback(async (pg = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: pg, limit, sort });
      if (category) { params.set('category', category); }
      if (search)   { params.set('search', search); }
      if (storeId)  { params.set('storeId', storeId); }

      const { data } = await api.get(`/products?${params}`);
      setProducts(data.data.products);
      setPagination(data.data.pagination);
      setPage(pg);
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [category, search, storeId, limit, sort]);

  useEffect(() => { fetch(1); }, [fetch]);

  return { products, loading, error, pagination, page, refetch: fetch };
}

export function useCategorySections(storeId) {
  const CATEGORIES = [
    'Vegetables & Fruits', 'Dairy & Eggs', 'Staples & Grains',
    'Snacks & Beverages', 'Personal Care', 'Household',
    'Meat & Seafood', 'Bakery', 'Frozen Foods', 'Baby & Kids',
  ];

  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const results = await Promise.all(
          CATEGORIES.map((cat) => {
            const params = new URLSearchParams({ category: cat, limit: 8, sort: 'name_asc' });
            if (storeId) { params.set('storeId', storeId); }
            return api.get(`/products?${params}`).then((r) => ({
              category: cat,
              products: r.data.data.products,
            }));
          }),
        );
        setSections(results.filter((s) => s.products.length > 0));
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    fetchAll();
  }, [storeId]);

  return { sections, loading };
}
