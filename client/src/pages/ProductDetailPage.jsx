import React, { useEffect, useState, memo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { api } from '../lib/api.js';
import Header from '../components/Header.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { StockPatchContext } from '../context/StockPatchContext.jsx';

const CATEGORY_BG = {
  'Vegetables & Fruits': 'bg-green-50',
  'Dairy & Eggs':        'bg-blue-50',
  'Staples & Grains':    'bg-yellow-50',
  'Snacks & Beverages':  'bg-purple-50',
  'Personal Care':       'bg-pink-50',
  'Household':           'bg-slate-50',
  'Meat & Seafood':      'bg-red-50',
  'Bakery':              'bg-amber-50',
  'Frozen Foods':        'bg-cyan-50',
  'Baby & Kids':         'bg-orange-50',
};

function StockBar({ stock }) {
  if (!stock) return null;
  const { available, onHand, isLowStock } = stock;
  const pct = onHand > 0 ? Math.min(100, Math.round((available / onHand) * 100)) : 0;
  const color = available === 0 ? 'bg-gray-300' : isLowStock ? 'bg-orange-400' : 'bg-green-400';
  return (
    <div className="mt-3">
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>Stock level</span>
        <span className={available === 0 ? 'text-red-500 font-semibold' : isLowStock ? 'text-orange-500 font-semibold' : 'text-green-600'}>
          {available === 0 ? 'Out of stock' : isLowStock ? `Only ${available} left` : `${available} in stock`}
        </span>
      </div>
      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <div className={`h-2 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedStore } = useStore();
  const { items, addToCart, updateQty } = useCart();
  const storeId = selectedStore?._id;

  const [product, setProduct]   = useState(null);
  const [related, setRelated]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [imgErr, setImgErr]     = useState(false);

  useEffect(() => {
    setLoading(true); setError(''); setImgErr(false);
    const url = storeId ? `/products/${id}?storeId=${storeId}` : `/products/${id}`;
    api.get(url)
      .then(({ data }) => { setProduct(data.data.product); setRelated(data.data.related ?? []); })
      .catch((e) => setError(e.response?.data?.message ?? 'Product not found'))
      .finally(() => setLoading(false));
  }, [id, storeId]);

  const cartItem  = items.find((i) => i._id === product?._id);
  const qty       = cartItem?.qty ?? 0;
  const available = product?.stock?.available ?? null;
  const isOOS     = available !== null && available === 0;
  const discount  = product ? (product.discountPct ?? (product.mrp > product.price
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0)) : 0;
  const bg        = product ? (CATEGORY_BG[product.category] ?? 'bg-gray-50') : 'bg-gray-50';

  if (loading) return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="mx-auto max-w-5xl px-4 py-8 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="animate-pulse rounded-2xl bg-gray-100 h-80" />
        <div className="space-y-3">
          <div className="h-4 w-24 rounded bg-gray-100 animate-pulse" />
          <div className="h-8 rounded bg-gray-100 animate-pulse" />
          <div className="h-4 w-1/2 rounded bg-gray-100 animate-pulse" />
        </div>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex flex-col items-center justify-center py-32 text-center">
        <div className="text-5xl mb-4">😕</div>
        <p className="text-lg font-semibold text-gray-700">{error}</p>
        <button onClick={() => navigate(-1)} className="mt-4 text-brand-600 hover:underline text-sm">← Go back</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="mx-auto max-w-5xl px-4 py-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-400 mb-5 flex-wrap">
          <Link to="/" className="hover:text-brand-600">Home</Link>
          <span>›</span>
          <button onClick={() => navigate(`/?category=${encodeURIComponent(product.category)}`)} className="hover:text-brand-600">
            {product.category}
          </button>
          <span>›</span>
          <span className="text-gray-700 font-medium truncate max-w-[200px]">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Image panel */}
          <div className={`rounded-2xl ${bg} flex items-center justify-center p-10 relative`}>
            {discount > 0 && (
              <span className="absolute top-4 left-4 rounded-full bg-green-500 px-3 py-1 text-xs font-bold text-white">
                {discount}% OFF
              </span>
            )}
            {product.images?.[0] && !imgErr ? (
              <img
                src={product.images[0]}
                alt={product.name}
                className="h-48 w-48 object-contain"
                onError={() => setImgErr(true)}
              />
            ) : (
              <span className="text-8xl">{product.emoji ?? '🛒'}</span>
            )}
          </div>

          {/* Info panel */}
          <div className="flex flex-col">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-600 mb-1">{product.brand}</span>
            <h1 className="text-2xl font-black text-gray-900 leading-tight">{product.name}</h1>
            <p className="mt-1 text-sm text-gray-500">{product.unit} · {product.category}</p>

            {product.description && (
              <p className="mt-3 text-sm text-gray-600 leading-relaxed">{product.description}</p>
            )}

            {/* Price */}
            <div className="mt-4 flex items-end gap-3">
              <span className="text-3xl font-black text-gray-900">Rs {product.price}</span>
              {product.mrp > product.price && (
                <span className="text-base text-gray-400 line-through mb-0.5">Rs {product.mrp}</span>
              )}
            </div>

            {/* Stock bar */}
            <StockBar stock={product.stock} />

            {/* Tags */}
            {product.tags?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {product.tags.slice(0, 6).map((t) => (
                  <span key={t} className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-500">{t}</span>
                ))}
              </div>
            )}

            {/* Add to cart */}
            <div className="mt-6">
              {isOOS ? (
                <div className="rounded-xl border-2 border-gray-200 py-3 text-center text-sm font-semibold text-gray-400">
                  Out of Stock
                </div>
              ) : qty === 0 ? (
                <button
                  onClick={() => addToCart(product)}
                  className="w-full rounded-xl bg-brand-600 py-3.5 text-base font-bold text-white hover:bg-brand-700 transition-colors"
                >
                  Add to Cart
                </button>
              ) : (
                <div className="flex items-center justify-between rounded-xl border-2 border-brand-500 overflow-hidden">
                  <button onClick={() => updateQty(product._id, qty - 1)}
                    className="px-5 py-3 text-2xl font-bold text-brand-600 hover:bg-brand-50">−</button>
                  <span className="text-lg font-bold text-brand-700">{qty} in cart</span>
                  <button onClick={() => addToCart(product)}
                    disabled={available !== null && qty >= available}
                    className="px-5 py-3 text-2xl font-bold text-brand-600 hover:bg-brand-50 disabled:opacity-30">+</button>
                </div>
              )}
              {!selectedStore && (
                <p className="mt-2 text-xs text-center text-orange-500">Select a store to see live stock</p>
              )}
            </div>

            {/* SKU / Barcode */}
            <div className="mt-4 text-xs text-gray-400 space-y-0.5">
              {product.sku && <p>SKU: {product.sku}</p>}
              {product.barcode && <p>Barcode: {product.barcode}</p>}
            </div>
          </div>
        </div>

        {/* Related products */}
        {related.length > 0 && (
          <div className="mt-10">
            <h2 className="text-lg font-bold text-gray-800 mb-4">More from {product.category}</h2>
            <StockPatchContext.Provider value={{}}>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {related.map((p) => <ProductCard key={p._id} product={p} />)}
              </div>
            </StockPatchContext.Provider>
          </div>
        )}
      </div>
    </div>
  );
}
