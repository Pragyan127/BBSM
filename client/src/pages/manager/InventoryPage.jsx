import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

function RestockModal({ item, storeId, onClose, onSuccess }) {
  const [qty, setQty] = useState('');
  const [deliveryRef, setDeliveryRef] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!qty || Number(qty) <= 0) { setError('Enter a valid quantity'); return; }
    setLoading(true);
    setError('');
    try {
      await api.post('/inventory/restock', {
        storeId,
        productId: item.productId._id,
        quantity: Number(qty),
        deliveryRef,
        note,
      });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message ?? 'Restock failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-800">Add Stock</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <div className="mb-4 flex items-center gap-3 rounded-xl bg-gray-50 p-3">
          <span className="text-3xl">{item.productId.emoji}</span>
          <div>
            <p className="font-semibold text-gray-800">{item.productId.name}</p>
            <p className="text-sm text-gray-400">{item.productId.brand} · {item.productId.unit}</p>
            <p className="text-sm text-gray-600">Current stock: <strong>{item.onHand}</strong> units</p>
          </div>
        </div>

        {error && <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Units received *</label>
            <input
              type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              placeholder="e.g. 50"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Delivery note / PO reference</label>
            <input
              type="text" value={deliveryRef} onChange={(e) => setDeliveryRef(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              placeholder="e.g. DN-2024-0892"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Notes</label>
            <input
              type="text" value={note} onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              placeholder="Optional"
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-gray-300 py-2 text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={loading}
              className="flex-1 rounded-lg bg-brand-600 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {loading ? 'Saving…' : 'Confirm Restock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AdjustModal({ item, storeId, onClose, onSuccess }) {
  const [delta, setDelta] = useState('');
  const [sign, setSign] = useState('+');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!delta || Number(delta) <= 0) { setError('Enter a valid amount'); return; }
    if (!note.trim()) { setError('Reason is required for adjustments'); return; }
    setLoading(true);
    setError('');
    try {
      await api.post('/inventory/adjust', {
        storeId,
        productId: item.productId._id,
        delta: sign === '+' ? Number(delta) : -Number(delta),
        note,
      });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message ?? 'Adjustment failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-800">Stock Adjustment</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <div className="mb-4 flex items-center gap-3 rounded-xl bg-gray-50 p-3">
          <span className="text-3xl">{item.productId.emoji}</span>
          <div>
            <p className="font-semibold">{item.productId.name}</p>
            <p className="text-sm text-gray-600">Current: <strong>{item.onHand}</strong> units</p>
          </div>
        </div>

        {error && <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Adjustment</label>
            <div className="flex gap-2">
              <select value={sign} onChange={(e) => setSign(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                <option value="+">+ Add</option>
                <option value="-">− Remove</option>
              </select>
              <input type="number" min="1" value={delta} onChange={(e) => setDelta(e.target.value)} required
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                placeholder="Units"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Reason (required) *</label>
            <input type="text" value={note} onChange={(e) => setNote(e.target.value)} required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              placeholder="e.g. Damaged during storage, Physical count correction"
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-gray-300 py-2 text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={loading}
              className="flex-1 rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? 'Saving…' : 'Save Adjustment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function InventoryPage() {
  const { user } = useAuth();
  const [stores, setStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterLowStock, setFilterLowStock] = useState(false);
  const [restockItem, setRestockItem] = useState(null);
  const [adjustItem, setAdjustItem] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Load stores
  useEffect(() => {
    api.get('/stores').then(({ data }) => {
      const list = data.data.stores;
      setStores(list);
      // Pre-select user's store if manager, else first store
      const mine = list.find((s) => s._id === user?.storeId);
      setSelectedStore(mine ?? list[0] ?? null);
    });
  }, [user]);

  const loadInventory = useCallback(async () => {
    if (!selectedStore) { return; }
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) { params.set('search', search); }
      if (filterLowStock) { params.set('lowStock', 'true'); }
      const { data } = await api.get(`/inventory/store/${selectedStore._id}?${params}`);
      setInventory(data.data.inventory);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [selectedStore, search, filterLowStock]);

  useEffect(() => { loadInventory(); }, [loadInventory]);

  const handleSuccess = (msg) => {
    setRestockItem(null);
    setAdjustItem(null);
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
    loadInventory();
  };

  const lowCount = inventory.filter((i) => i.isLowStock).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top nav */}
      <div className="border-b bg-white px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-sm text-brand-600 hover:underline">← Storefront</Link>
            <h1 className="text-lg font-bold text-gray-800">📦 Inventory Management</h1>
          </div>
          <Link to="/manager/movements" className="text-sm text-blue-600 hover:underline">View Audit Log →</Link>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* Store selector */}
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <label className="text-sm font-medium text-gray-600">Store:</label>
          <select
            value={selectedStore?._id ?? ''}
            onChange={(e) => setSelectedStore(stores.find((s) => s._id === e.target.value))}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            {stores.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name.replace('Bhat-Bhateni ', '')} ({s.city}) {s.status !== 'active' ? `— ${s.status}` : ''}
              </option>
            ))}
          </select>

          {lowCount > 0 && (
            <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-600">
              ⚠️ {lowCount} low stock items
            </span>
          )}
        </div>

        {/* Search + filter bar */}
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products…"
            className="flex-1 rounded-xl border border-gray-300 px-4 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm">
            <input type="checkbox" checked={filterLowStock} onChange={(e) => setFilterLowStock(e.target.checked)} className="accent-brand-600" />
            Low stock only
          </label>
        </div>

        {successMsg && (
          <div className="mb-4 rounded-xl bg-green-50 p-3 text-sm font-medium text-green-700">✅ {successMsg}</div>
        )}

        {/* Inventory table */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-xs font-semibold uppercase text-gray-500">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-center">On Hand</th>
                <th className="px-4 py-3 text-center">Reserved</th>
                <th className="px-4 py-3 text-center">Available</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b">
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 animate-pulse rounded bg-gray-100" /></td>
                    ))}
                  </tr>
                ))
              ) : inventory.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400">No inventory records found</td></tr>
              ) : inventory.map((item) => (
                <tr key={item._id} className={`border-b transition-colors hover:bg-gray-50 ${item.isLowStock ? 'bg-red-50' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{item.productId?.emoji}</span>
                      <div>
                        <p className="font-medium text-gray-800">{item.productId?.name}</p>
                        <p className="text-xs text-gray-400">{item.productId?.brand} · {item.productId?.unit} · {item.productId?.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-gray-800">{item.onHand}</td>
                  <td className="px-4 py-3 text-center text-gray-500">{item.reserved}</td>
                  <td className="px-4 py-3 text-center font-semibold text-green-600">{item.available}</td>
                  <td className="px-4 py-3 text-center">
                    {item.isLowStock ? (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">Low Stock</span>
                    ) : (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-600">OK</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setRestockItem(item)}
                        className="rounded-lg bg-brand-600 px-3 py-1 text-xs font-semibold text-white hover:bg-brand-700"
                      >+ Restock</button>
                      <button onClick={() => setAdjustItem(item)}
                        className="rounded-lg border border-blue-300 px-3 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                      >Adjust</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && inventory.length > 0 && (
            <div className="border-t bg-gray-50 px-4 py-2 text-xs text-gray-400">
              {inventory.length} products · {inventory.reduce((s, i) => s + i.onHand, 0).toLocaleString()} total units
            </div>
          )}
        </div>
      </div>

      {restockItem && (
        <RestockModal
          item={restockItem}
          storeId={selectedStore._id}
          onClose={() => setRestockItem(null)}
          onSuccess={() => handleSuccess(`Restocked ${restockItem.productId.name} successfully`)}
        />
      )}
      {adjustItem && (
        <AdjustModal
          item={adjustItem}
          storeId={selectedStore._id}
          onClose={() => setAdjustItem(null)}
          onSuccess={() => handleSuccess(`Stock for ${adjustItem.productId.name} adjusted successfully`)}
        />
      )}
    </div>
  );
}
