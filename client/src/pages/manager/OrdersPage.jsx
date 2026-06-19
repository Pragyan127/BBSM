import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../lib/api.js';
import { useOrderSocket } from '../../hooks/useSocket.js';

const STATUS_STYLE = {
  pending:   { bg: 'bg-yellow-100 text-yellow-800',  dot: 'bg-yellow-400' },
  confirmed: { bg: 'bg-blue-100 text-blue-800',      dot: 'bg-blue-400'   },
  packed:    { bg: 'bg-purple-100 text-purple-800',   dot: 'bg-purple-400' },
  shipped:   { bg: 'bg-indigo-100 text-indigo-800',   dot: 'bg-indigo-400' },
  delivered: { bg: 'bg-green-100 text-green-800',     dot: 'bg-green-500'  },
  cancelled: { bg: 'bg-red-100 text-red-800',         dot: 'bg-red-400'    },
};

// What action to offer for each status
const NEXT_ACTION = {
  pending:   { label: '✅ Confirm',  next: 'confirmed' },
  confirmed: { label: '📦 Pack',     next: 'packed'    },
  packed:    { label: '🚚 Ship',     next: 'shipped'   },
  shipped:   { label: '✔️ Deliver',  next: 'delivered' },
};

const TABS = ['all', 'pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];

function OrderRow({ order, onStatusUpdate }) {
  const [open, setOpen]       = useState(false);
  const [loading, setLoading] = useState(false);
  const ss = STATUS_STYLE[order.status] ?? STATUS_STYLE.pending;
  const nextAction = NEXT_ACTION[order.status];

  const advance = async () => {
    if (!nextAction) return;
    setLoading(true);
    try {
      await api.patch(`/orders/${order._id}/status`, {
        status: nextAction.next,
        note: `Updated by manager`,
      });
      onStatusUpdate(order._id, nextAction.next);
    } catch (e) {
      alert(e.response?.data?.message ?? 'Failed to update');
    } finally { setLoading(false); }
  };

  const cancel = async () => {
    if (!window.confirm('Cancel this order?')) return;
    setLoading(true);
    try {
      await api.post(`/orders/${order._id}/cancel`, { reason: 'Cancelled by manager' });
      onStatusUpdate(order._id, 'cancelled');
    } catch (e) {
      alert(e.response?.data?.message ?? 'Failed to cancel');
    } finally { setLoading(false); }
  };

  return (
    <div className="rounded-2xl border bg-white shadow-sm overflow-hidden">
      {/* Header row */}
      <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors"
           onClick={() => setOpen((v) => !v)}>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-gray-800 text-sm">{order.orderNumber}</span>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${ss.bg}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${ss.dot}`} />
              {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
            </span>
            {order.payment?.status === 'paid' && (
              <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-600">💳 Paid</span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-3 text-xs text-gray-500 flex-wrap">
            <span>👤 {order.customerId?.name ?? 'Customer'}</span>
            <span>📞 {order.delivery?.phone || '—'}</span>
            <span>🕐 {new Date(order.createdAt).toLocaleDateString('en-NP', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' })}</span>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-bold text-gray-900">Rs {order.pricing?.total}</div>
          <div className="text-xs text-gray-400">{order.items?.length} item{order.items?.length !== 1 ? 's' : ''}</div>
        </div>
        <span className="text-gray-400 text-sm ml-1">{open ? '▲' : '▼'}</span>
      </div>

      {/* Expanded details */}
      {open && (
        <div className="border-t px-4 py-4 space-y-4 bg-gray-50/60">
          {/* Items list */}
          <div className="space-y-1.5">
            {order.items?.map((item) => (
              <div key={item.productId} className="flex items-center gap-2 text-sm">
                <span className="text-lg">{item.emoji}</span>
                <span className="flex-1 text-gray-700">{item.name}</span>
                <span className="text-gray-400">×{item.qty}</span>
                <span className="font-semibold text-gray-800">Rs {item.subtotal ?? item.price * item.qty}</span>
              </div>
            ))}
          </div>

          {/* Pricing breakdown */}
          <div className="rounded-xl border bg-white p-3 text-sm space-y-1">
            <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>Rs {order.pricing?.subtotal}</span></div>
            {(order.pricing?.delivery ?? order.pricing?.deliveryFee) > 0 && (
              <div className="flex justify-between text-gray-600"><span>Delivery</span><span>Rs {order.pricing.delivery ?? order.pricing.deliveryFee}</span></div>
            )}
            <div className="flex justify-between font-bold text-gray-900 border-t pt-1"><span>Total</span><span>Rs {order.pricing?.total}</span></div>
          </div>

          {/* Delivery address */}
          <div className="text-sm text-gray-600">
            <p className="font-semibold text-gray-700 mb-0.5">📍 Delivery Address</p>
            <p>{order.delivery?.address}</p>
            <p>{order.delivery?.city}</p>
            {order.delivery?.notes && <p className="text-gray-400 italic mt-0.5">"{order.delivery.notes}"</p>}
          </div>

          {/* Payment */}
          <div className="text-xs text-gray-500">
            Payment: <strong>{order.payment?.method?.toUpperCase()}</strong> ·{' '}
            Status: <strong className={order.payment?.status === 'paid' ? 'text-green-600' : 'text-orange-500'}>
              {order.payment?.status}
            </strong>
          </div>

          {/* Actions */}
          {order.status !== 'delivered' && order.status !== 'cancelled' && (
            <div className="flex gap-2 flex-wrap">
              {nextAction && (
                <button
                  onClick={advance}
                  disabled={loading}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {loading ? 'Updating…' : nextAction.label}
                </button>
              )}
              {['pending', 'confirmed'].includes(order.status) && (
                <button
                  onClick={cancel}
                  disabled={loading}
                  className="rounded-xl border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  Cancel Order
                </button>
              )}
            </div>
          )}

          {/* Timeline */}
          {order.timeline?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">Timeline</p>
              <div className="space-y-1">
                {[...order.timeline].reverse().map((t, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-gray-500">
                    <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400 mt-1" />
                    <span className="capitalize font-medium text-gray-700">{t.status}</span>
                    {t.note && <span>— {t.note}</span>}
                    <span className="ml-auto whitespace-nowrap">
                      {new Date(t.changedAt ?? t.createdAt).toLocaleTimeString('en-NP', { hour:'2-digit', minute:'2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ManagerOrdersPage() {
  const { user } = useAuth();
  const storeId = user?.storeId?._id ?? user?.storeId;

  const [orders, setOrders]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch]       = useState('');
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(1);
  const PAGE_SIZE = 20;

  const fetchOrders = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: PAGE_SIZE });
      if (activeTab !== 'all') params.set('status', activeTab);
      const { data } = await api.get(`/orders/store/${storeId}?${params}`);
      setOrders(data.data.orders);
      setTotal(data.data.total);
    } catch (e) {
      console.error(e);
    } finally { setLoading(false); }
  }, [storeId, activeTab, page]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  // Live updates
  useOrderSocket(useCallback((updated) => {
    setOrders((prev) =>
      prev.map((o) => o._id === updated._id ? { ...o, ...updated } : o)
    );
  }, []));

  const handleStatusUpdate = (orderId, newStatus) => {
    setOrders((prev) => prev.map((o) => o._id === orderId ? { ...o, status: newStatus } : o));
  };

  const filtered = search.trim()
    ? orders.filter((o) =>
        o.orderNumber?.toLowerCase().includes(search.toLowerCase()) ||
        o.customerId?.name?.toLowerCase().includes(search.toLowerCase()) ||
        o.delivery?.phone?.includes(search)
      )
    : orders;

  // Count by status for tab badges
  const counts = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="sticky top-0 z-10 border-b bg-white px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/manager" className="text-brand-600 hover:underline text-sm">← Dashboard</Link>
            <h1 className="text-lg font-bold text-gray-800">Orders</h1>
            {user?.storeId?.name && (
              <span className="rounded-full bg-gray-100 px-3 py-0.5 text-xs text-gray-500">
                📍 {(user.storeId.name ?? '').replace('Bhat-Bhateni ', '')}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">{total} total</span>
            <button onClick={fetchOrders} className="text-xs text-brand-600 hover:underline">↻ Refresh</button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-4 space-y-4">
        {/* Status tabs */}
        <div className="flex gap-1.5 flex-wrap">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => { setActiveTab(t); setPage(1); }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                activeTab === t
                  ? 'bg-brand-600 text-white'
                  : 'bg-white border text-gray-600 hover:bg-gray-50'
              }`}
            >
              {t === 'all' ? 'All' : t}
              {t !== 'all' && counts[t] > 0 && (
                <span className="ml-1.5 rounded-full bg-black/10 px-1.5 py-0.5 text-[10px]">{counts[t]}</span>
              )}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 rounded-xl border bg-white px-3 py-2">
          <span className="text-gray-400">🔍</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order #, customer name, or phone…"
            className="flex-1 text-sm outline-none text-gray-700 placeholder:text-gray-400"
          />
          {search && <button onClick={() => setSearch('')} className="text-gray-400 text-xs">✕</button>}
        </div>

        {/* Orders list */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-2xl border bg-white p-4 h-20" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border bg-white py-16 text-center text-gray-400">
            <div className="text-4xl mb-2">📭</div>
            <p>{orders.length === 0 ? 'No orders yet for this store.' : 'No orders match your filter.'}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((o) => (
              <OrderRow key={o._id} order={o} onStatusUpdate={handleStatusUpdate} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {total > PAGE_SIZE && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
              className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40 hover:bg-gray-50">← Prev</button>
            <span className="text-sm text-gray-500">Page {page} of {Math.ceil(total / PAGE_SIZE)}</span>
            <button onClick={() => setPage((p) => p + 1)} disabled={page >= Math.ceil(total / PAGE_SIZE)}
              className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40 hover:bg-gray-50">Next →</button>
          </div>
        )}
      </div>
    </div>
  );
}
