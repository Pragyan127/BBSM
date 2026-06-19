import React, { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart }       from '../context/CartContext.jsx';
import { useStockPatch } from '../context/StockPatchContext.jsx';

// ── Category palette ──────────────────────────────────────────
const CATEGORY_THEME = {
  'Vegetables & Fruits': { bg: 'bg-gradient-to-br from-green-50 to-emerald-100',  accent: '#10b981' },
  'Dairy & Eggs':        { bg: 'bg-gradient-to-br from-blue-50 to-sky-100',        accent: '#3b82f6' },
  'Staples & Grains':    { bg: 'bg-gradient-to-br from-yellow-50 to-amber-100',    accent: '#f59e0b' },
  'Snacks & Beverages':  { bg: 'bg-gradient-to-br from-purple-50 to-violet-100',   accent: '#8b5cf6' },
  'Personal Care':       { bg: 'bg-gradient-to-br from-pink-50 to-rose-100',       accent: '#ec4899' },
  'Household':           { bg: 'bg-gradient-to-br from-slate-50 to-gray-100',      accent: '#64748b' },
  'Meat & Seafood':      { bg: 'bg-gradient-to-br from-red-50 to-orange-100',      accent: '#ef4444' },
  'Bakery':              { bg: 'bg-gradient-to-br from-amber-50 to-yellow-100',    accent: '#f97316' },
  'Frozen Foods':        { bg: 'bg-gradient-to-br from-cyan-50 to-sky-100',        accent: '#06b6d4' },
  'Baby & Kids':         { bg: 'bg-gradient-to-br from-orange-50 to-peach-100',    accent: '#fb923c' },
};

// ── Product image with error fallback ─────────────────────────
function ProductImage({ src, alt, emoji, isOutOfStock }) {
  const [err, setErr] = useState(false);
  const fadeCls = isOutOfStock ? 'grayscale opacity-50' : '';

  if (src && !err) {
    return (
      <img
        src={src}
        alt={alt}
        className={`h-24 w-24 object-contain drop-shadow-sm transition-transform duration-200 group-hover:scale-105 ${fadeCls}`}
        onError={() => setErr(true)}
      />
    );
  }
  return (
    <span
      className={`text-5xl leading-none select-none transition-transform duration-200 group-hover:scale-105 ${fadeCls}`}
      style={{ filter: isOutOfStock ? 'grayscale(1)' : 'none' }}
    >
      {emoji ?? '🛒'}
    </span>
  );
}

// ── Main card ─────────────────────────────────────────────────
function ProductCard({ product }) {
  const { items, addToCart, updateQty } = useCart();
  const stockPatch = useStockPatch();

  const cartItem   = items.find((i) => i._id === product._id);
  const qty        = cartItem?.qty ?? 0;
  const theme      = CATEGORY_THEME[product.category] ?? { bg: 'bg-gradient-to-br from-gray-50 to-gray-100', accent: '#6b7280' };
  const discount   = product.discountPct ?? (product.mrp > product.price
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0);

  const liveStock    = stockPatch[product._id];
  const stock        = liveStock ?? product.stock;
  const available    = stock?.available ?? null;
  const isOutOfStock = available !== null && available === 0;
  const isLowStock   = available !== null && available > 0 && available <= 5;
  const maxQty       = available ?? 99;

  return (
    <div
      className={`group flex flex-col rounded-2xl border bg-white overflow-hidden
        transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5
        ${isOutOfStock ? 'border-gray-100 opacity-60' : 'border-gray-100 hover:border-gray-200'}`}
      style={{ height: '100%' }}
    >
      {/* ── Image zone — FIXED height 120px ── */}
      <Link to={`/product/${product._id}`} className="block flex-shrink-0">
        <div className={`relative flex h-[120px] items-center justify-center ${theme.bg}`}>
          <ProductImage
            src={product.images?.[0]}
            alt={product.name}
            emoji={product.emoji}
            isOutOfStock={isOutOfStock}
          />

          {/* Discount badge */}
          {!isOutOfStock && discount > 0 && (
            <span className="absolute left-2 top-2 flex items-center gap-0.5 rounded-full bg-green-500 px-2 py-0.5 text-[10px] font-black text-white shadow-sm">
              {discount}% OFF
            </span>
          )}

          {/* Out of stock */}
          {isOutOfStock && (
            <span className="absolute inset-0 flex items-end justify-center pb-2">
              <span className="rounded-full bg-gray-900/60 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                Out of Stock
              </span>
            </span>
          )}

          {/* Low stock */}
          {isLowStock && !isOutOfStock && (
            <span className="absolute right-2 top-2 rounded-full bg-orange-400 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
              {available} left
            </span>
          )}
        </div>
      </Link>

      {/* ── Info zone — fixed structure, grows to fill remaining space ── */}
      <Link to={`/product/${product._id}`} className="flex flex-1 flex-col px-3 pt-2.5 pb-1">
        {/* Brand — 1 line, fixed height */}
        <p className="h-4 truncate text-[10px] font-medium uppercase tracking-wide text-gray-400">
          {product.brand}
        </p>

        {/* Name — always exactly 2 lines (line-clamp-2 + fixed min-height) */}
        <h3
          className="mt-0.5 line-clamp-2 text-[13px] font-bold leading-snug text-gray-800"
          style={{ minHeight: '2.4em' }}   /* reserves space for 2 lines always */
        >
          {product.name}
        </h3>

        {/* Unit — 1 line */}
        <p className="mt-0.5 h-4 truncate text-[11px] text-gray-400">{product.unit}</p>

        {/* Price row */}
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span className="text-[15px] font-black text-gray-900">Rs {product.price}</span>
          {product.mrp > product.price && (
            <span className="text-[11px] text-gray-400 line-through">Rs {product.mrp}</span>
          )}
        </div>
      </Link>

      {/* ── Cart control — always pinned at bottom ── */}
      <div className="flex-shrink-0 px-3 pb-3 pt-1" onClick={(e) => e.stopPropagation()}>
        {isOutOfStock ? (
          <div className="flex h-[34px] items-center justify-center rounded-xl border border-gray-200 text-[11px] font-semibold text-gray-400">
            Unavailable
          </div>
        ) : qty === 0 ? (
          <button
            onClick={() => addToCart(product)}
            className="flex h-[34px] w-full items-center justify-center rounded-xl border-2 border-brand-500 text-sm font-black text-brand-600 transition-all hover:bg-brand-600 hover:text-white active:scale-95"
          >
            ADD
          </button>
        ) : (
          <div className="flex h-[34px] items-center justify-between rounded-xl border-2 border-brand-500 bg-brand-50">
            <button
              onClick={() => updateQty(product._id, qty - 1)}
              className="flex h-full w-9 items-center justify-center rounded-l-xl text-xl font-black text-brand-600 transition-colors hover:bg-brand-100 active:scale-95"
            >−</button>
            <span className="min-w-[22px] text-center text-sm font-black text-brand-700">{qty}</span>
            <button
              onClick={() => addToCart(product)}
              disabled={qty >= maxQty}
              className="flex h-full w-9 items-center justify-center rounded-r-xl text-xl font-black text-brand-600 transition-colors hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-30 active:scale-95"
            >+</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(ProductCard);
