import React, { useState, useCallback, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Header from '../components/Header.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useProducts } from '../hooks/useProducts.js';
import { StockPatchContext } from '../context/StockPatchContext.jsx';
import { useStoreSocket } from '../hooks/useSocket.js';

function Results({ query, storeId }) {
  const { products, loading, error } = useProducts({ search: query, storeId, limit: 40 });

  if (loading) return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 mt-4">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-gray-100 bg-white p-3">
          <div className="mb-3 h-28 rounded-xl bg-gray-100" />
          <div className="h-3 rounded bg-gray-100" />
          <div className="mt-2 h-3 w-2/3 rounded bg-gray-100" />
        </div>
      ))}
    </div>
  );

  if (error) return <p className="mt-8 text-center text-red-500">{error}</p>;

  if (!query.trim()) return (
    <div className="mt-16 text-center text-gray-400">
      <div className="text-5xl mb-3">🔍</div>
      <p>Type something to search</p>
    </div>
  );

  if (products.length === 0) return (
    <div className="mt-16 text-center">
      <div className="text-5xl mb-3">😕</div>
      <p className="text-lg font-semibold text-gray-700">No results for "<strong>{query}</strong>"</p>
      <p className="mt-1 text-sm text-gray-400">Try: milk, tomato, wai wai, gundruk, rice</p>
    </div>
  );

  return (
    <>
      <p className="mt-4 text-sm text-gray-500">
        {products.length} result{products.length !== 1 ? 's' : ''} for "<strong>{query}</strong>"
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {products.map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
    </>
  );
}

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(initialQ);
  const [stockPatch, setStockPatch] = useState({});
  const { selectedStore } = useStore();
  const storeId = selectedStore?._id;

  // Keep URL in sync
  useEffect(() => {
    const q = searchParams.get('q') ?? '';
    setQuery(q);
  }, [searchParams]);

  const handleSearch = useCallback((q) => {
    setQuery(q);
    setSearchParams(q ? { q } : {}, { replace: true });
  }, [setSearchParams]);

  useStoreSocket(storeId, useCallback((update) => {
    setStockPatch((prev) => ({
      ...prev,
      [update.productId]: {
        available: update.available,
        onHand: update.onHand,
        reserved: update.reserved,
        isLowStock: update.isLowStock,
      },
    }));
  }, []));

  return (
    <div className="min-h-screen bg-gray-50">
      <Header onSearch={handleSearch} />

      <main className="mx-auto max-w-7xl px-4 py-4">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
          <Link to="/" className="hover:text-brand-600">Home</Link>
          <span>›</span>
          <span className="text-gray-600">Search</span>
          {query && <><span>›</span><span className="text-gray-800 font-medium">{query}</span></>}
        </div>

        <StockPatchContext.Provider value={stockPatch}>
          <Results query={query} storeId={storeId} />
        </StockPatchContext.Provider>
      </main>
    </div>
  );
}
