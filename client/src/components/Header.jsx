import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Header({ onSearch }) {
  const { user, logout } = useAuth();
  const { selectedStore, nearbyStores, selectStore } = useStore();
  const { count } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [showStoreMenu, setShowStoreMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [storeSearch, setStoreSearch] = useState('');
  const searchRef = useRef(null);
  const debounceRef = useRef(null);
  const storeSearchRef = useRef(null);

  const isHome = location.pathname === '/';

  const doSearch = (q) => {
    if (!q.trim()) return;
    if (isHome) {
      onSearch?.(q.trim());       // inline search on storefront
    } else {
      navigate(`/search?q=${encodeURIComponent(q.trim())}`);
    }
  };

  const handleSearch = (val) => {
    setQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val), 350);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    clearTimeout(debounceRef.current);
    doSearch(query);
    searchRef.current?.blur();
  };

  useEffect(() => () => clearTimeout(debounceRef.current), []);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-md">
      {/* Top bar */}
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        {/* Logo */}
        <Link to="/" className="shrink-0">
          <div className="flex items-center gap-1">
            <span className="text-2xl font-black text-brand-600">BB</span>
            <div className="leading-tight">
              <div className="text-[10px] font-bold uppercase tracking-widest text-brand-600">Bhat</div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Bhateni</div>
            </div>
          </div>
        </Link>

        {/* Store selector */}
        <div className="relative shrink-0">
          <button
            onClick={() => setShowStoreMenu((v) => !v)}
            className="flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm hover:bg-gray-100"
          >
            <span className="text-base">📍</span>
            <div className="max-w-[120px] text-left">
              <div className="truncate text-xs font-semibold text-gray-800">
                {selectedStore ? selectedStore.name.replace('Bhat-Bhateni ', '') : 'Select Store'}
              </div>
              <div className="text-[10px] text-gray-400">{selectedStore?.city ?? 'Kathmandu'}</div>
            </div>
            <span className="text-gray-400">▾</span>
          </button>

          {showStoreMenu && (
            <div className="absolute left-0 top-full z-50 mt-1 w-72 rounded-xl border border-gray-100 bg-white shadow-xl flex flex-col"
                 style={{ maxHeight: '70vh' }}>
              {/* Header */}
              <div className="border-b px-4 py-2 text-xs font-semibold uppercase text-gray-400 shrink-0">
                Choose Store
              </div>

              {/* Search */}
              <div className="border-b px-3 py-2 shrink-0">
                <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5">
                  <span className="text-gray-400 text-xs">🔍</span>
                  <input
                    ref={storeSearchRef}
                    type="text"
                    value={storeSearch}
                    onChange={(e) => setStoreSearch(e.target.value)}
                    placeholder="Search city or store…"
                    className="flex-1 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400"
                    autoFocus
                  />
                  {storeSearch && (
                    <button onClick={() => setStoreSearch('')} className="text-gray-400 hover:text-gray-600 text-xs">✕</button>
                  )}
                </div>
              </div>

              {/* Scrollable list */}
              <div className="overflow-y-auto flex-1">
                {(() => {
                  const q = storeSearch.trim().toLowerCase();
                  const filtered = q
                    ? nearbyStores.filter(
                        (s) =>
                          s.name.toLowerCase().includes(q) ||
                          s.city.toLowerCase().includes(q) ||
                          s.province?.toLowerCase().includes(q),
                      )
                    : nearbyStores;

                  if (filtered.length === 0) {
                    return (
                      <div className="px-4 py-6 text-center text-sm text-gray-400">No stores found.</div>
                    );
                  }

                  return filtered.map((s) => (
                    <button
                      key={s._id}
                      onClick={() => { selectStore(s); setShowStoreMenu(false); setStoreSearch(''); }}
                      className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-brand-50 transition-colors ${
                        selectedStore?._id === s._id ? 'bg-brand-50 font-semibold text-brand-700' : 'text-gray-700'
                      }`}
                    >
                      <div>
                        <div className="font-medium">{s.name.replace('Bhat-Bhateni ', '')}</div>
                        <div className="text-xs text-gray-400">{s.city} · {s.province}</div>
                      </div>
                      {s.distanceKm != null && (
                        <span className="text-xs text-gray-400 shrink-0 ml-2">{s.distanceKm} km</span>
                      )}
                    </button>
                  ));
                })()}
              </div>
            </div>
          )}
        </div>

        {/* Search bar */}
        <form onSubmit={handleSubmit} className="flex flex-1 items-center rounded-xl border-2 border-brand-500 bg-white px-3 py-2">
          <span className="mr-2 text-gray-400">🔍</span>
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder='Search "milk", "tomato", "wai wai"...'
            className="flex-1 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400"
          />
          {query && (
            <button type="button" onClick={() => { setQuery(''); onSearch?.(''); }} className="ml-1 text-gray-400 hover:text-gray-600">✕</button>
          )}
        </form>

        {/* Stores map link */}
        <Link to="/stores" className="shrink-0 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 hidden sm:block">
          🗺️ Stores
        </Link>

        {/* Cart */}
        <Link to="/cart" className="relative shrink-0 rounded-lg bg-brand-600 px-3 py-2 text-white hover:bg-brand-700">
          <span className="text-lg">🛒</span>
          {count > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </Link>

        {/* User */}
        <div className="relative shrink-0">
          {user ? (
            <>
              <button
                onClick={() => setShowUserMenu((v) => !v)}
                className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                  {user.name[0].toUpperCase()}
                </div>
                <span className="hidden max-w-[80px] truncate text-gray-700 sm:block">{user.name.split(' ')[0]}</span>
                <span className="text-gray-400">▾</span>
              </button>
              {showUserMenu && (
                <div className="absolute right-0 top-full z-50 mt-1 w-44 rounded-xl border border-gray-100 bg-white shadow-xl">
                  <div className="border-b px-4 py-2 text-xs text-gray-400">{user.email}</div>
                  {user.role === 'cashier' && (
                    <Link to="/pos" onClick={() => setShowUserMenu(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">🖥️ POS Terminal</Link>
                  )}
                  {(user.role === 'manager' || user.role === 'admin') && (<>
                    <Link to="/manager" onClick={() => setShowUserMenu(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">📊 Dashboard</Link>
                    <Link to="/manager/inventory" onClick={() => setShowUserMenu(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">📦 Inventory</Link>
                  </>)}
                  {user.role === 'admin' && (
                    <Link to="/admin/employees" onClick={() => setShowUserMenu(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">👷 Employees</Link>
                  )}
                  <Link to="/orders"  onClick={() => setShowUserMenu(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">📦 My Orders</Link>
                  <Link to="/profile" onClick={() => setShowUserMenu(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">👤 My Profile</Link>
                  <div className="border-t" />
                  <button onClick={() => { logout(); setShowUserMenu(false); }} className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50">
                    Sign out
                  </button>
                </div>
              )}
            </>
          ) : (
            <Link to="/login" className="rounded-lg border border-brand-600 px-3 py-2 text-sm font-semibold text-brand-600 hover:bg-brand-50">
              Sign in
            </Link>
          )}
        </div>
      </div>

      {/* Dismiss menus on outside click */}
      {(showStoreMenu || showUserMenu) && (
        <div className="fixed inset-0 z-40" onClick={() => { setShowStoreMenu(false); setShowUserMenu(false); setStoreSearch(''); }} />
      )}
    </header>
  );
}
