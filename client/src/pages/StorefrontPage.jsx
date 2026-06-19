import React, { useState, useCallback } from 'react';
import Header from '../components/Header.jsx';
import CategoryStrip from '../components/CategoryStrip.jsx';
import ProductSection from '../components/ProductSection.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useCategorySections, useProducts } from '../hooks/useProducts.js';
import { StockPatchContext } from '../context/StockPatchContext.jsx';
import { useStoreSocket } from '../hooks/useSocket.js';

// ── Search results grid ───────────────────────────────────────────
function SearchResults({ query, storeId }) {
  const { products, loading, error } = useProducts({ search: query, storeId });

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="animate-pulse rounded-2xl border border-gray-100 bg-white p-3">
            <div className="mb-3 h-28 rounded-xl bg-gray-100" />
            <div className="h-3 rounded bg-gray-100" />
            <div className="mt-1.5 h-3 w-2/3 rounded bg-gray-100" />
          </div>
        ))}
      </div>
    );
  }
  if (error) return <p className="text-center text-red-500">{error}</p>;
  if (products.length === 0) {
    return (
      <div className="py-16 text-center">
        <div className="mb-3 text-5xl">🔍</div>
        <p className="text-lg font-semibold text-gray-700">No results for "{query}"</p>
        <p className="mt-1 text-sm text-gray-400">Try: milk, tomato, rice, wai wai</p>
      </div>
    );
  }
  return (
    <div>
      <p className="mb-4 text-sm text-gray-500">{products.length} results for "<strong>{query}</strong>"</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {products.map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
    </div>
  );
}

// ── Category view ─────────────────────────────────────────────────
function CategoryView({ category, storeId, onBack }) {
  const { products, loading } = useProducts({ category, storeId });
  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <button onClick={onBack} className="text-sm text-brand-600 hover:underline">← All</button>
        <h2 className="text-xl font-bold text-gray-800">{category}</h2>
      </div>
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-gray-100 bg-white p-3">
              <div className="mb-3 h-28 rounded-xl bg-gray-100" />
              <div className="h-3 rounded bg-gray-100" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </div>
  );
}

// ── Home sections ─────────────────────────────────────────────────
function HomeSections({ storeId, onSeeAll }) {
  const { sections, loading } = useCategorySections(storeId);
  if (loading) {
    return (
      <div className="space-y-8">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i}>
            <div className="mb-3 h-6 w-48 animate-pulse rounded bg-gray-100" />
            <div className="flex gap-3">
              {Array.from({ length: 5 }).map((_, j) => (
                <div key={j} className="w-44 shrink-0 animate-pulse rounded-2xl border border-gray-100 bg-white p-3">
                  <div className="mb-3 h-28 rounded-xl bg-gray-100" />
                  <div className="h-3 rounded bg-gray-100" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div>
      {sections.map((s) => (
        <ProductSection key={s.category} category={s.category} products={s.products} onSeeAll={onSeeAll} />
      ))}
    </div>
  );
}

// ── Main storefront ───────────────────────────────────────────────
export default function StorefrontPage() {
  const { selectedStore, requiresChoice, nearbyStores, selectStore } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState(null);
  const [stockPatch, setStockPatch] = useState({});
  const storeId = selectedStore?._id;

  // Live stock updates via Socket.io
  useStoreSocket(storeId, useCallback((update) => {
    setStockPatch((prev) => ({
      ...prev,
      [update.productId]: {
        available:  update.available,
        onHand:     update.onHand,
        reserved:   update.reserved,
        isLowStock: update.isLowStock,
      },
    }));
  }, []));

  const handleSearch = useCallback((q) => {
    setSearchQuery(q);
    if (q) setActiveCategory(null);
  }, []);

  const handleCategorySelect = (cat) => {
    setActiveCategory(cat);
    setSearchQuery('');
  };

  const isSearching = searchQuery.length > 0;
  const isBrowsingCategory = !!activeCategory && !isSearching;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header onSearch={handleSearch} />
      <CategoryStrip activeCategory={activeCategory} onSelect={handleCategorySelect} />

      {/* Store picker modal */}
      {requiresChoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-1 text-lg font-bold">Multiple stores near you</h3>
            <p className="mb-4 text-sm text-gray-500">Choose which store you'd like to order from:</p>
            {nearbyStores.filter((s) => s.withinDeliveryZone).map((s) => (
              <button
                key={s._id}
                onClick={() => selectStore(s)}
                className="mb-2 flex w-full items-center justify-between rounded-xl border-2 border-gray-100 px-4 py-3 hover:border-brand-400 hover:bg-brand-50"
              >
                <div className="text-left">
                  <div className="font-semibold">{s.name.replace('Bhat-Bhateni ', '')}</div>
                  <div className="text-xs text-gray-400">{s.city}</div>
                </div>
                <span className="text-sm text-brand-600">{s.distanceKm} km →</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6">
      <StockPatchContext.Provider value={stockPatch}>
        {isSearching ? (
          <SearchResults query={searchQuery} storeId={storeId} />
        ) : isBrowsingCategory ? (
          <CategoryView category={activeCategory} storeId={storeId} onBack={() => setActiveCategory(null)} />
        ) : (
          <>
            {/* ── HERO BANNER ── */}
            <div className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-800 p-6 text-white shadow-xl sm:p-10">
              {/* Decorative circles */}
              <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/5" />
              <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-white/5" />
              <div className="pointer-events-none absolute right-32 bottom-4 h-24 w-24 rounded-full bg-white/10" />

              {/* Floating emojis */}
              <span className="pointer-events-none absolute right-8 top-6 text-5xl opacity-20 sm:opacity-30">🛒</span>
              <span className="pointer-events-none absolute right-24 bottom-6 text-4xl opacity-20 sm:opacity-30">🥬</span>
              <span className="pointer-events-none absolute right-44 top-8 text-3xl opacity-10">🥚</span>

              <div className="relative">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-300" />
                  Nepal's Largest Supermarket · {selectedStore ? selectedStore.name.replace('Bhat-Bhateni ', '') : '29 stores nationwide'}
                </div>
                <h1 className="text-2xl font-black leading-tight sm:text-4xl">
                  Groceries delivered<br />
                  <span className="text-brand-200">fresh to your door 🚚</span>
                </h1>
                <p className="mt-2 text-sm text-brand-100 sm:text-base">
                  Real-time stock • Order tracking • Pay with eSewa, Khalti or FonePay
                </p>

                {/* Trust chips */}
                <div className="mt-5 flex flex-wrap gap-2">
                  {[
                    { icon: '⚡', label: 'Fast Delivery' },
                    { icon: '✅', label: 'Fresh Guaranteed' },
                    { icon: '💳', label: 'eSewa · Khalti · FonePay' },
                    { icon: '🔒', label: 'Secure Checkout' },
                  ].map((t) => (
                    <span key={t.label}
                      className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                      <span>{t.icon}</span>{t.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* ── PROMO STRIP ── */}
            <div className="mb-8 flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {[
                { emoji:'🎁', title:'Free Delivery', sub:'On orders above Rs 2,000', grad:'from-green-500 to-emerald-600' },
                { emoji:'⚡', title:'Same Day Delivery', sub:'Order before 4 PM', grad:'from-blue-500 to-sky-600' },
                { emoji:'💳', title:'Digital Payments', sub:'eSewa · Khalti · FonePay', grad:'from-purple-500 to-violet-600' },
                { emoji:'🥬', title:'Farm Fresh',  sub:'Sourced directly from farms', grad:'from-orange-500 to-amber-500' },
              ].map((p) => (
                <div key={p.title}
                  className={`flex shrink-0 items-center gap-3 rounded-2xl bg-gradient-to-r ${p.grad} px-5 py-3 text-white shadow-sm`}>
                  <span className="text-2xl">{p.emoji}</span>
                  <div>
                    <p className="text-xs font-black">{p.title}</p>
                    <p className="text-[10px] text-white/80">{p.sub}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* ── SHOP BY CATEGORY ── */}
            <div className="mb-8">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-black text-gray-800">Shop by Category</h2>
                <span className="text-xs text-gray-400">10 categories</span>
              </div>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                {[
                  { name:'Vegetables & Fruits', emoji:'🥦', grad:'from-green-400 to-emerald-500',  label:'Veggies'    },
                  { name:'Dairy & Eggs',         emoji:'🥛', grad:'from-blue-400 to-sky-500',        label:'Dairy'      },
                  { name:'Staples & Grains',     emoji:'🌾', grad:'from-amber-400 to-yellow-500',   label:'Staples'    },
                  { name:'Snacks & Beverages',   emoji:'🍿', grad:'from-purple-400 to-violet-500',  label:'Snacks'     },
                  { name:'Personal Care',        emoji:'🧴', grad:'from-pink-400 to-rose-500',      label:'Care'       },
                  { name:'Household',            emoji:'🏠', grad:'from-slate-400 to-gray-500',     label:'Home'       },
                  { name:'Meat & Seafood',       emoji:'🍗', grad:'from-red-400 to-orange-500',     label:'Meat'       },
                  { name:'Bakery',               emoji:'🍞', grad:'from-orange-400 to-amber-500',   label:'Bakery'     },
                  { name:'Frozen Foods',         emoji:'❄️', grad:'from-cyan-400 to-sky-500',       label:'Frozen'     },
                  { name:'Baby & Kids',          emoji:'👶', grad:'from-orange-300 to-pink-400',    label:'Baby'       },
                ].map((c) => (
                  <button
                    key={c.name}
                    onClick={() => handleCategorySelect(c.name)}
                    className="group flex flex-col items-center gap-1.5 rounded-2xl p-2 transition-all hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${c.grad} shadow-sm transition-transform duration-200 group-hover:scale-110`}>
                      <span className="text-2xl leading-none">{c.emoji}</span>
                    </div>
                    <span className="text-center text-[10px] font-bold leading-tight text-gray-700">{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <HomeSections storeId={storeId} onSeeAll={handleCategorySelect} />
          </>
        )}
      </StockPatchContext.Provider>
      </main>
    </div>
  );
}
