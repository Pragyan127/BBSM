import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { Link } from 'react-router-dom';

const PAYMENT_METHODS = [
  { value: 'cash',   label: '💵 Cash',   desc: 'Count and collect cash' },
  { value: 'esewa',  label: '🟢 eSewa',  desc: 'QR / mobile payment' },
  { value: 'khalti', label: '🟣 Khalti', desc: 'QR / mobile payment' },
];

export default function POSPage() {
  const { user, logout } = useAuth();
  const storeId = user?.storeId?._id ?? user?.storeId;

  const [query, setQuery]         = useState('');
  const [results, setResults]     = useState([]);
  const [searching, setSearching] = useState(false);
  const [bill, setBill]           = useState([]);  // [{ product, qty }]
  const [payMethod, setPayMethod] = useState('cash');
  const [cashGiven, setCashGiven] = useState('');
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt]     = useState(null);
  const [error, setError]         = useState('');
  const searchRef  = useRef(null);
  const debounceRef = useRef(null);

  // Focus search on mount
  useEffect(() => { searchRef.current?.focus(); }, []);

  const searchProducts = useCallback(async (q) => {
    if (!q.trim() || !storeId) { setResults([]); return; }
    setSearching(true);
    try {
      // Try barcode first
      if (/^\d{8,}$/.test(q.trim())) {
        const { data } = await api.get(`/products/lookup/barcode/${q.trim()}`);
        addToBill(data.data.product);
        setQuery('');
        setResults([]);
        return;
      }
      const { data } = await api.get(`/products?search=${encodeURIComponent(q)}&storeId=${storeId}&limit=8`);
      setResults(data.data.products);
    } catch { setResults([]); }
    finally { setSearching(false); }
  }, [storeId]);

  const handleInput = (val) => {
    setQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchProducts(val), 250);
  };

  const addToBill = (product) => {
    setBill((prev) => {
      const existing = prev.find((b) => b.product._id === product._id);
      if (existing) return prev.map((b) => b.product._id === product._id ? { ...b, qty: b.qty + 1 } : b);
      return [...prev, { product, qty: 1 }];
    });
    setResults([]);
    setQuery('');
    searchRef.current?.focus();
  };

  const updateBillQty = (id, qty) => {
    if (qty <= 0) { setBill((prev) => prev.filter((b) => b.product._id !== id)); return; }
    setBill((prev) => prev.map((b) => b.product._id === id ? { ...b, qty } : b));
  };

  const subtotal = bill.reduce((s, b) => s + b.product.price * b.qty, 0);
  const change   = Number(cashGiven) - subtotal;

  const processSale = async () => {
    if (!bill.length) return;
    setProcessing(true);
    setError('');
    try {
      const { data } = await api.post('/orders', {
        storeId,
        items: bill.map(({ product, qty }) => ({
          productId: product._id,
          name: product.name,
          emoji: product.emoji,
          sku: product.sku,
          price: product.price,
          qty,
        })),
        delivery: {
          name:    'Walk-in Customer',
          phone:   '',
          address: `${user?.storeId?.name ?? 'Store'} — Counter Sale`,
          city:    user?.storeId?.city ?? '',
        },
        paymentMethod: payMethod === 'cash' ? 'cod' : payMethod,
        cartId: `pos-${user._id}-${Date.now()}`,
      });

      // Auto-confirm as delivered (in-store sale)
      await api.patch(`/orders/${data.data.order._id}/status`, {
        status: 'delivered',
        note: `POS sale by ${user.name}`,
      });

      setReceipt({ order: data.data.order, bill, subtotal, cashGiven: Number(cashGiven), change, payMethod });
      setBill([]);
      setCashGiven('');
    } catch (err) {
      setError(err.response?.data?.message ?? 'Sale failed. Please try again.');
    } finally { setProcessing(false); }
  };

  const newSale = () => { setReceipt(null); searchRef.current?.focus(); };

  if (receipt) return <Receipt receipt={receipt} onNew={newSale} />;

  return (
    <div className="flex h-screen flex-col bg-gray-900 text-white">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-gray-700 bg-gray-800 px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="text-xl font-black text-brand-400">BB</span>
          <span className="text-sm font-bold text-white">POS Terminal</span>
          {user?.storeId?.name && (
            <span className="rounded-full bg-gray-700 px-3 py-0.5 text-xs text-gray-300">
              📍 {user.storeId.name?.replace('Bhat-Bhateni ', '') ?? ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-400">
          <span>👤 {user?.name}</span>
          <Link to="/manager" className="text-brand-400 hover:underline text-xs">Dashboard</Link>
          <button onClick={logout} className="text-red-400 hover:underline text-xs">Sign out</button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left: Product search */}
        <div className="flex w-1/2 flex-col border-r border-gray-700">
          {/* Search */}
          <div className="border-b border-gray-700 p-4">
            <div className="flex items-center gap-2 rounded-xl bg-gray-700 px-4 py-2.5">
              <span className="text-gray-400">🔍</span>
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => handleInput(e.target.value)}
                placeholder="Search product or scan barcode…"
                className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
              />
              {searching && <span className="text-xs text-gray-500">searching…</span>}
              {query && <button onClick={() => { setQuery(''); setResults([]); }} className="text-gray-500 hover:text-gray-300">✕</button>}
            </div>
          </div>

          {/* Search results */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {results.length > 0 ? results.map((p) => (
              <button key={p._id} onClick={() => addToBill(p)}
                className="flex w-full items-center gap-3 rounded-xl bg-gray-800 px-4 py-3 text-left hover:bg-gray-700 transition-colors">
                <span className="text-2xl">{p.emoji ?? '🛒'}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-white truncate">{p.name}</div>
                  <div className="text-xs text-gray-400">{p.brand} · {p.unit}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-brand-400">Rs {p.price}</div>
                  {p.stock != null && (
                    <div className={`text-xs ${p.stock.available <= 5 ? 'text-orange-400' : 'text-gray-500'}`}>
                      {p.stock.available} in stock
                    </div>
                  )}
                </div>
              </button>
            )) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-600 gap-2 py-20">
                <span className="text-4xl">🛒</span>
                <span className="text-sm">Search a product or scan a barcode to add it</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Bill */}
        <div className="flex w-1/2 flex-col bg-gray-850">
          {/* Bill header */}
          <div className="flex items-center justify-between border-b border-gray-700 bg-gray-800 px-5 py-3">
            <span className="font-bold text-white">Current Bill</span>
            {bill.length > 0 && (
              <button onClick={() => setBill([])} className="text-xs text-red-400 hover:underline">Clear all</button>
            )}
          </div>

          {/* Bill items */}
          <div className="flex-1 overflow-y-auto">
            {bill.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-600 text-sm">
                No items added yet
              </div>
            ) : bill.map(({ product, qty }) => (
              <div key={product._id} className="flex items-center gap-3 border-b border-gray-700 px-4 py-3">
                <span className="text-xl shrink-0">{product.emoji ?? '🛒'}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white truncate">{product.name}</div>
                  <div className="text-xs text-gray-400">Rs {product.price} × {qty}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => updateBillQty(product._id, qty - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-700 text-white hover:bg-gray-600 text-lg font-bold">−</button>
                  <span className="w-8 text-center font-bold text-white">{qty}</span>
                  <button onClick={() => updateBillQty(product._id, qty + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-700 text-white hover:bg-gray-600 text-lg font-bold">+</button>
                  <button onClick={() => updateBillQty(product._id, 0)}
                    className="ml-1 text-red-400 hover:text-red-300 text-sm">✕</button>
                </div>
                <div className="w-20 text-right font-bold text-brand-400">
                  Rs {product.price * qty}
                </div>
              </div>
            ))}
          </div>

          {/* Payment panel */}
          <div className="border-t border-gray-700 bg-gray-800 p-4 space-y-3">
            {error && <div className="rounded-lg bg-red-900/40 px-3 py-2 text-sm text-red-400">{error}</div>}

            {/* Subtotal */}
            <div className="flex items-center justify-between text-lg font-bold">
              <span className="text-gray-300">Total</span>
              <span className="text-brand-400">Rs {subtotal}</span>
            </div>

            {/* Payment method */}
            <div className="flex gap-2">
              {PAYMENT_METHODS.map((m) => (
                <button key={m.value} onClick={() => setPayMethod(m.value)}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${payMethod === m.value ? 'bg-brand-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
                  {m.label}
                </button>
              ))}
            </div>

            {/* Cash given / change */}
            {payMethod === 'cash' && (
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <label className="text-xs text-gray-400 mb-1 block">Cash Given</label>
                  <input
                    type="number"
                    value={cashGiven}
                    onChange={(e) => setCashGiven(e.target.value)}
                    placeholder={`${subtotal}`}
                    className="w-full rounded-lg bg-gray-700 px-3 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                {cashGiven && Number(cashGiven) >= subtotal && (
                  <div className="text-right">
                    <div className="text-xs text-gray-400">Change</div>
                    <div className="text-lg font-bold text-green-400">Rs {change}</div>
                  </div>
                )}
              </div>
            )}

            {/* Process button */}
            <button
              onClick={processSale}
              disabled={processing || bill.length === 0}
              className="w-full rounded-xl bg-brand-600 py-3.5 text-base font-bold text-white hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {processing ? 'Processing…' : `✅ Complete Sale · Rs ${subtotal}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Receipt({ receipt, onNew }) {
  const { order, bill, subtotal, cashGiven, change, payMethod } = receipt;
  const now = new Date();

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Printable receipt */}
        <div id="receipt" className="bg-white rounded-2xl p-6 text-gray-800 font-mono text-sm">
          <div className="text-center mb-4">
            <div className="text-2xl font-black text-brand-600">BHAT-BHATENI</div>
            <div className="text-xs text-gray-500">Super Market · POS Receipt</div>
            <div className="text-xs text-gray-400 mt-1">
              {now.toLocaleDateString('en-NP')} {now.toLocaleTimeString('en-NP')}
            </div>
            <div className="text-xs font-bold mt-1">{order.orderNumber}</div>
          </div>

          <div className="border-t border-dashed pt-3 mb-3">
            {bill.map(({ product, qty }) => (
              <div key={product._id} className="flex justify-between py-0.5">
                <span className="flex-1 truncate">{product.emoji} {product.name} ×{qty}</span>
                <span className="shrink-0 pl-2">Rs {product.price * qty}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-dashed pt-2 space-y-1">
            <div className="flex justify-between font-bold">
              <span>TOTAL</span><span>Rs {subtotal}</span>
            </div>
            {payMethod === 'cash' && cashGiven > 0 && (<>
              <div className="flex justify-between text-gray-500">
                <span>Cash</span><span>Rs {cashGiven}</span>
              </div>
              <div className="flex justify-between text-green-600 font-bold">
                <span>Change</span><span>Rs {change}</span>
              </div>
            </>)}
            <div className="flex justify-between text-xs text-gray-400">
              <span>Payment</span>
              <span className="capitalize">{payMethod === 'cash' ? 'Cash' : payMethod}</span>
            </div>
          </div>

          <div className="border-t border-dashed mt-3 pt-2 text-center text-xs text-gray-400">
            Thank you for shopping at Bhat-Bhateni!<br />
            <span className="text-[10px]">Items once sold are not returnable without receipt</span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 flex gap-3">
          <button onClick={() => window.print()}
            className="flex-1 rounded-xl bg-gray-700 py-3 text-sm font-bold text-white hover:bg-gray-600">
            🖨️ Print
          </button>
          <button onClick={onNew}
            className="flex-1 rounded-xl bg-brand-600 py-3 text-sm font-bold text-white hover:bg-brand-700">
            + New Sale
          </button>
        </div>
      </div>
    </div>
  );
}
