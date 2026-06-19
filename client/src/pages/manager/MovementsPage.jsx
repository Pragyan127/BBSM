import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../lib/api.js';

const TYPE_STYLE = {
  received:  { bg: 'bg-green-100 text-green-700',  icon: '📥', label: 'Received'  },
  sale:      { bg: 'bg-blue-100 text-blue-700',    icon: '🛒', label: 'Sale'      },
  pos_sale:  { bg: 'bg-blue-100 text-blue-700',    icon: '🖥️', label: 'POS Sale'  },
  reserved:  { bg: 'bg-yellow-100 text-yellow-700',icon: '🔒', label: 'Reserved'  },
  released:  { bg: 'bg-gray-100 text-gray-600',    icon: '🔓', label: 'Released'  },
  adjusted:  { bg: 'bg-purple-100 text-purple-700',icon: '✏️', label: 'Adjusted'  },
  damaged:   { bg: 'bg-red-100 text-red-700',      icon: '⚠️', label: 'Damaged'   },
  returned:  { bg: 'bg-orange-100 text-orange-700',icon: '↩️', label: 'Returned'  },
};

const TYPE_FILTERS = ['all', 'received', 'sale', 'pos_sale', 'adjusted', 'damaged', 'returned'];

export default function MovementsPage() {
  const { user } = useAuth();
  const storeId = user?.storeId?._id ?? user?.storeId;

  const [movements, setMovements] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch]       = useState('');
  const [error, setError]         = useState('');

  const fetchMovements = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/inventory/movements/store/${storeId}`);
      setMovements(data.data.movements);
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to load movements');
    } finally { setLoading(false); }
  }, [storeId]);

  useEffect(() => { fetchMovements(); }, [fetchMovements]);

  const filtered = movements.filter((m) => {
    if (typeFilter !== 'all' && m.type !== typeFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        m.productId?.name?.toLowerCase().includes(q) ||
        m.productId?.sku?.toLowerCase().includes(q) ||
        m.performedBy?.name?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Summary stats
  const totalIn  = movements.filter((m) => m.delta > 0).reduce((s, m) => s + m.delta, 0);
  const totalOut = movements.filter((m) => m.delta < 0).reduce((s, m) => s + Math.abs(m.delta), 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b bg-white px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/manager" className="text-brand-600 hover:underline text-sm">← Dashboard</Link>
            <h1 className="text-lg font-bold text-gray-800">Stock Movements</h1>
            {user?.storeId?.name && (
              <span className="rounded-full bg-gray-100 px-3 py-0.5 text-xs text-gray-500">
                📍 {user.storeId.name.replace('Bhat-Bhateni ', '')}
              </span>
            )}
          </div>
          <button onClick={fetchMovements} className="text-xs text-brand-600 hover:underline">↻ Refresh</button>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-5 space-y-4">

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border bg-white p-4 text-center shadow-sm">
            <div className="text-2xl font-black text-gray-800">{movements.length}</div>
            <div className="text-xs text-gray-500 mt-0.5">Total Events</div>
          </div>
          <div className="rounded-2xl border bg-white p-4 text-center shadow-sm">
            <div className="text-2xl font-black text-green-600">+{totalIn}</div>
            <div className="text-xs text-gray-500 mt-0.5">Units In</div>
          </div>
          <div className="rounded-2xl border bg-white p-4 text-center shadow-sm">
            <div className="text-2xl font-black text-red-500">−{totalOut}</div>
            <div className="text-xs text-gray-500 mt-0.5">Units Out</div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Type filter pills */}
          <div className="flex flex-wrap gap-1.5">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                  typeFilter === t ? 'bg-brand-600 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'
                }`}
              >
                {t === 'all' ? 'All Types' : (TYPE_STYLE[t]?.icon + ' ' + TYPE_STYLE[t]?.label ?? t)}
              </button>
            ))}
          </div>
          {/* Search */}
          <div className="ml-auto flex items-center gap-2 rounded-xl border bg-white px-3 py-1.5">
            <span className="text-gray-400 text-sm">🔍</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product or staff…"
              className="w-44 text-sm outline-none text-gray-700 placeholder:text-gray-400"
            />
            {search && <button onClick={() => setSearch('')} className="text-gray-400 text-xs">✕</button>}
          </div>
        </div>

        {/* Table */}
        <div className="rounded-2xl border bg-white shadow-sm overflow-hidden">
          {error && <div className="p-4 text-sm text-red-500">{error}</div>}

          {loading ? (
            <div className="divide-y">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-5 py-3">
                  <div className="h-4 w-16 animate-pulse rounded bg-gray-100" />
                  <div className="h-4 flex-1 animate-pulse rounded bg-gray-100" />
                  <div className="h-4 w-20 animate-pulse rounded bg-gray-100" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <div className="text-4xl mb-2">📋</div>
              <p>{movements.length === 0 ? 'No stock movements recorded yet.' : 'No results match your filter.'}</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  <th className="px-5 py-3">Product</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3 text-center">Delta</th>
                  <th className="px-4 py-3 text-center">Before → After</th>
                  <th className="px-4 py-3">By</th>
                  <th className="px-4 py-3">Note</th>
                  <th className="px-4 py-3 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((m) => {
                  const ts = TYPE_STYLE[m.type] ?? { bg: 'bg-gray-100 text-gray-600', icon: '•', label: m.type };
                  return (
                    <tr key={m._id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{m.productId?.emoji ?? '🛒'}</span>
                          <div>
                            <div className="font-medium text-gray-800 leading-tight">{m.productId?.name ?? '—'}</div>
                            <div className="text-xs text-gray-400">{m.productId?.sku}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ts.bg}`}>
                          {ts.icon} {ts.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`font-bold ${m.delta > 0 ? 'text-green-600' : 'text-red-500'}`}>
                          {m.delta > 0 ? `+${m.delta}` : m.delta}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-xs text-gray-500">
                        {m.previousOnHand ?? '—'} → {m.newOnHand ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs">
                        {m.performedBy?.name ?? 'System'}
                      </td>
                      <td className="px-4 py-3 text-gray-400 text-xs max-w-[160px] truncate">
                        {m.note ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-gray-400 whitespace-nowrap">
                        {new Date(m.createdAt).toLocaleDateString('en-NP', { month: 'short', day: 'numeric' })}
                        {' '}
                        {new Date(m.createdAt).toLocaleTimeString('en-NP', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <p className="text-xs text-gray-400 text-right">Showing {filtered.length} of {movements.length} events (last 200)</p>
      </div>
    </div>
  );
}
