import React, { useRef } from 'react';
import ProductCard from './ProductCard.jsx';
import { CATEGORIES } from './CategoryStrip.jsx';

// Category gradient headers
const SECTION_STYLE = {
  'Vegetables & Fruits': { gradient: 'from-green-500 to-emerald-600',  light: 'bg-green-50',  text: 'text-green-800',  bar: 'bg-green-500'  },
  'Dairy & Eggs':        { gradient: 'from-blue-500 to-sky-600',        light: 'bg-blue-50',   text: 'text-blue-800',   bar: 'bg-blue-500'   },
  'Staples & Grains':    { gradient: 'from-amber-500 to-yellow-600',    light: 'bg-amber-50',  text: 'text-amber-900',  bar: 'bg-amber-500'  },
  'Snacks & Beverages':  { gradient: 'from-purple-500 to-violet-600',   light: 'bg-purple-50', text: 'text-purple-800', bar: 'bg-purple-500' },
  'Personal Care':       { gradient: 'from-pink-500 to-rose-500',       light: 'bg-pink-50',   text: 'text-pink-800',   bar: 'bg-pink-500'   },
  'Household':           { gradient: 'from-slate-500 to-gray-600',      light: 'bg-slate-50',  text: 'text-slate-800',  bar: 'bg-slate-500'  },
  'Meat & Seafood':      { gradient: 'from-red-500 to-orange-500',      light: 'bg-red-50',    text: 'text-red-800',    bar: 'bg-red-500'    },
  'Bakery':              { gradient: 'from-orange-500 to-amber-500',    light: 'bg-orange-50', text: 'text-orange-800', bar: 'bg-orange-500' },
  'Frozen Foods':        { gradient: 'from-cyan-500 to-sky-500',        light: 'bg-cyan-50',   text: 'text-cyan-800',   bar: 'bg-cyan-500'   },
  'Baby & Kids':         { gradient: 'from-orange-400 to-pink-400',     light: 'bg-orange-50', text: 'text-orange-800', bar: 'bg-orange-400' },
};

export default function ProductSection({ category, products, onSeeAll }) {
  const scrollRef = useRef(null);
  const cat   = CATEGORIES.find((c) => c.name === category);
  const style = SECTION_STYLE[category] ?? { gradient: 'from-brand-500 to-brand-600', light: 'bg-gray-50', text: 'text-gray-800', bar: 'bg-brand-500' };

  const scroll = (dir) => {
    scrollRef.current?.scrollBy({ left: dir * 680, behavior: 'smooth' });
  };

  if (!products || products.length === 0) return null;

  return (
    <section className="mb-10">
      {/* ── Section header ── */}
      <div className={`mb-4 flex items-center justify-between rounded-2xl px-4 py-3 ${style.light}`}>
        <div className="flex items-center gap-3">
          {/* Gradient accent pill */}
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${style.gradient} shadow-sm`}>
            <span className="text-xl leading-none">{cat?.emoji ?? '🛒'}</span>
          </div>
          <div>
            <h2 className={`text-base font-black ${style.text}`}>{category}</h2>
            <p className="text-[11px] text-gray-400">{products.length} products</p>
          </div>
        </div>
        <button
          onClick={() => onSeeAll?.(category)}
          className={`flex items-center gap-1 rounded-full bg-gradient-to-r ${style.gradient} px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90`}
        >
          See all <span>→</span>
        </button>
      </div>

      {/* ── Product row ── */}
      <div className="relative">
        {/* Left arrow */}
        <button
          onClick={() => scroll(-1)}
          className="absolute -left-4 top-1/2 z-10 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white p-2 shadow-lg ring-1 ring-gray-100 transition-all hover:scale-110 hover:shadow-xl sm:flex"
          aria-label="Scroll left"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 12L6 8l4-4" stroke="#374151" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <div
          ref={scrollRef}
          className="grid auto-cols-[176px] grid-flow-col gap-3 overflow-x-auto pb-2 scrollbar-hide"
          style={{ scrollSnapType: 'x mandatory' }}
        >
          {products.map((product) => (
            <div
              key={product._id}
              className="snap-start"
              style={{ scrollSnapAlign: 'start' }}
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        {/* Right arrow */}
        <button
          onClick={() => scroll(1)}
          className="absolute -right-4 top-1/2 z-10 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white p-2 shadow-lg ring-1 ring-gray-100 transition-all hover:scale-110 hover:shadow-xl sm:flex"
          aria-label="Scroll right"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 4l4 4-4 4" stroke="#374151" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </section>
  );
}
