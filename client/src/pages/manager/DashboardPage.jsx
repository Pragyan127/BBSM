import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const MOVEMENT_TYPE_STYLE = {
  restock:     'bg-green-100 text-green-700',
  sale:        'bg-blue-100 text-blue-700',
  adjustment:  'bg-purple-100 text-purple-700',
  reservation: 'bg-yellow-100 text-yellow-700',
  release:     'bg-gray-100 text-gray-600',
};
const MOVEMENT_ICON = { restock:'📦', sale:'🛒', adjustment:'✏️', reservation:'🔒', release:'🔓' };

const STATUS_STYLE = {
  pending:'bg-yellow-100 text-yellow-700', confirmed:'bg-blue-100 text-blue-700',
  packed:'bg-purple-100 text-purple-700', shipped:'bg-indigo-100 text-indigo-700',
  delivered:'bg-green-100 text-green-700', cancelled:'bg-red-100 text-red-600',
};

function MiniBar({ value, max, color = 'bg-brand-500' }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-500 w-8 text-right">{pct}%</span>
    </div>
  );
}

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [invStats, setInvStats]   = useState(null);
  const [movements, setMovements] = useState([]);
  const [lowStock, setLowStock]   = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [orders, setOrders]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [period, setPeriod]       = useState(30);

  const storeId = user?.storeId
    ? (typeof user.storeId === 'object' ? user.storeId._id ?? user.storeId : user.storeId)
    : null;

  const load = useCallback(async () => {
    if (!storeId) { setLoading(false); return; }
    try {
      const [invRes, movRes, lowRes, anaRes, ordRes] = await Promise.all([
        api.get(`/inventory/store/${storeId}`),
        api.get(`/inventory/movements/store/${storeId}`),
        api.get(`/inventory/low-stock/store/${storeId}`),
        api.get(`/admin/analytics?storeId=${storeId}&days=${period}`),
        api.get(`/orders/store/${storeId}?limit=6`),
      ]);
      const inv = invRes.data.data.inventory;
      setInvStats({
        total: inv.length,
        inStock: inv.filter((i) => i.available > 0).length,
        lowStock: inv.filter((i) => i.isLowStock).length,
        outOfStock: inv.filter((i) => i.available === 0).length,
      });
      setMovements(movRes.data.data.movements.slice(0, 6));
      setLowStock(lowRes.data.data.items.slice(0, 5));
      setAnalytics(anaRes.data.data);
      setOrders(ordRes.data.data.orders);
    } finally { setLoading(false); }
  }, [storeId, period]);

  useEffect(() => { load(); }, [load]);

  const maxDailyRevenue = analytics?.dailyRevenue?.reduce((m, d) => Math.max(m, d.revenue), 0) ?? 1;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <div className="border-b bg-white px-6 py-4 shadow-sm sticky top-0 z-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-1">
              <span className="text-xl font-black text-brand-600">BB</span>
            </Link>
            <span className="text-gray-300">/</span>
            <h1 className="text-base font-bold text-gray-800">Manager Dashboard</h1>
            {user?.storeId?.name && (
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                {typeof user.storeId === 'object' ? user.storeId.name?.replace('Bhat-Bhateni ','') : ''}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <select value={period} onChange={(e) => setPeriod(Number(e.target.value))}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-600 outline-none">
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
            <span className="text-sm text-gray-500">👤 {user?.name}</span>
            <button onClick={logout} className="text-xs text-red-500 hover:underline">Sign out</button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-6 space-y-6">

        {/* Quick nav */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {[
            { to:'/manager/inventory', icon:'📦', label:'Inventory',   color:'bg-blue-50 border-blue-100 text-blue-700' },
            { to:'/manager/orders',    icon:'🛒', label:'Orders',      color:'bg-indigo-50 border-indigo-100 text-indigo-700' },
            { to:'/manager/products',  icon:'🏷️', label:'Products',    color:'bg-orange-50 border-orange-100 text-orange-700' },
            { to:'/manager/movements', icon:'📊', label:'Movements',   color:'bg-purple-50 border-purple-100 text-purple-700' },
            { to:'/pos',               icon:'🖥️', label:'POS Terminal',color:'bg-teal-50 border-teal-100 text-teal-700' },
          ].map(({ to, icon, label, color }) => (
            <Link key={to} to={to} className={`rounded-xl border p-4 hover:shadow-md transition-shadow ${color} flex items-center gap-3`}>
              <span className="text-2xl">{icon}</span>
              <span className="font-semibold text-sm">{label}</span>
            </Link>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="animate-pulse rounded-xl bg-white border h-24"/>)}
          </div>
        ) : (
          <>
            {/* Revenue + order KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label:'Revenue',        value:`Rs ${(analytics?.revenue ?? 0).toLocaleString()}`, color:'text-green-600',  bg:'bg-green-50'  },
                { label:'Total Orders',   value: analytics?.totalOrders ?? 0,                        color:'text-blue-600',   bg:'bg-blue-50'   },
                { label:'Delivered',      value: analytics?.deliveredOrders ?? 0,                    color:'text-brand-600',  bg:'bg-brand-50'  },
                { label:'Low Stock SKUs', value: invStats?.lowStock ?? 0,                            color:'text-orange-500', bg:'bg-orange-50' },
              ].map(({ label, value, color, bg }) => (
                <div key={label} className={`rounded-xl border ${bg} p-5 shadow-sm`}>
                  <div className={`text-2xl font-bold ${color}`}>{value}</div>
                  <div className="text-xs text-gray-500 mt-1">{label} · last {period}d</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* Daily revenue mini-chart */}
              <div className="lg:col-span-2 rounded-xl border bg-white shadow-sm p-5">
                <h2 className="font-semibold text-gray-800 mb-4">📈 Daily Revenue (last {period} days)</h2>
                {analytics?.dailyRevenue?.length === 0 ? (
                  <div className="text-sm text-gray-400 text-center py-8">No sales data yet.</div>
                ) : (
                  <div className="space-y-1.5">
                    {(analytics?.dailyRevenue ?? []).slice(-14).map((d) => (
                      <div key={d._id} className="flex items-center gap-3">
                        <span className="text-[11px] text-gray-400 w-20 shrink-0">{d._id.slice(5)}</span>
                        <div className="flex-1 h-5 bg-gray-100 rounded overflow-hidden">
                          <div
                            className="h-full bg-brand-400 rounded"
                            style={{ width: `${Math.round((d.revenue / maxDailyRevenue) * 100)}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-gray-600 w-20 text-right">Rs {d.revenue.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Orders by status */}
              <div className="rounded-xl border bg-white shadow-sm p-5">
                <h2 className="font-semibold text-gray-800 mb-4">📋 Orders by Status</h2>
                {analytics?.ordersByStatus?.length === 0 ? (
                  <div className="text-sm text-gray-400 text-center py-8">No orders yet.</div>
                ) : (
                  <div className="space-y-3">
                    {(analytics?.ordersByStatus ?? []).map((s) => (
                      <div key={s._id} className="flex items-center justify-between">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[s._id] ?? 'bg-gray-100 text-gray-600'}`}>
                          {s._id}
                        </span>
                        <span className="font-bold text-gray-700">{s.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* Top products */}
              <div className="lg:col-span-2 rounded-xl border bg-white shadow-sm overflow-hidden">
                <div className="border-b px-5 py-3 flex items-center justify-between">
                  <h2 className="font-semibold text-gray-800">🏆 Top Products by Sales</h2>
                  <span className="text-xs text-gray-400">last {period} days</span>
                </div>
                {analytics?.topProducts?.length === 0 ? (
                  <div className="p-8 text-center text-sm text-gray-400">No sales data yet.</div>
                ) : (
                  <div className="divide-y divide-gray-50">
                    {(analytics?.topProducts ?? []).map((p, i) => {
                      const maxQty = analytics.topProducts[0]?.totalQty ?? 1;
                      return (
                        <div key={p._id} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50">
                          <span className="text-gray-400 text-sm font-bold w-5">#{i + 1}</span>
                          <span className="text-xl">{p.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-gray-800 truncate">{p.name}</div>
                            <MiniBar value={p.totalQty} max={maxQty} />
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-sm font-bold text-gray-700">{p.totalQty} sold</div>
                            <div className="text-xs text-gray-400">Rs {p.totalRevenue?.toLocaleString()}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right column: low stock + recent movements */}
              <div className="space-y-6">
                <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between border-b px-4 py-3">
                    <h2 className="font-semibold text-gray-800 text-sm">⚠️ Low Stock</h2>
                    <Link to="/manager/inventory?lowStock=true" className="text-xs text-brand-600 hover:underline">View all</Link>
                  </div>
                  {lowStock.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-gray-400">All stocked ✅</div>
                  ) : lowStock.map((item) => (
                    <div key={item._id} className="flex items-center justify-between border-b px-4 py-2.5 last:border-0 hover:bg-gray-50">
                      <span className="text-sm truncate">{item.productId?.emoji} {item.productId?.name}</span>
                      <span className={`text-xs font-bold shrink-0 ml-2 ${item.onHand === 0 ? 'text-red-500' : 'text-orange-500'}`}>{item.onHand}</span>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
                  <div className="border-b px-4 py-3">
                    <h2 className="font-semibold text-gray-800 text-sm">📋 Recent Movements</h2>
                  </div>
                  {movements.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-gray-400">No movements yet.</div>
                  ) : movements.map((m) => (
                    <div key={m._id} className="flex items-center gap-2 border-b px-4 py-2.5 last:border-0 hover:bg-gray-50">
                      <span className="shrink-0">{MOVEMENT_ICON[m.type] ?? '📝'}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-gray-700 truncate">{m.productId?.emoji} {m.productId?.name}</div>
                        <div className="text-[10px] text-gray-400">
                          <span className={`rounded px-1 ${MOVEMENT_TYPE_STYLE[m.type]}`}>{m.type}</span>
                          {' · '}{new Date(m.createdAt).toLocaleDateString('en-NP', { day:'numeric', month:'short' })}
                        </div>
                      </div>
                      <span className={`text-xs font-bold shrink-0 ${m.quantity > 0 ? 'text-green-600' : 'text-red-500'}`}>
                        {m.quantity > 0 ? '+' : ''}{m.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent orders */}
            {orders.length > 0 && (
              <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
                <div className="border-b px-5 py-3 flex items-center justify-between">
                  <h2 className="font-semibold text-gray-800">🛒 Recent Orders</h2>
                  <Link to="/manager/orders" className="text-xs text-brand-600 hover:underline">View all →</Link>
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500">
                    <tr>
                      <th className="px-4 py-2 text-left">Order</th>
                      <th className="px-4 py-2 text-left">Customer</th>
                      <th className="px-4 py-2 text-left">Items</th>
                      <th className="px-4 py-2 text-right">Total</th>
                      <th className="px-4 py-2 text-center">Status</th>
                      <th className="px-4 py-2 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {orders.map((o) => (
                      <tr key={o._id} className="hover:bg-gray-50">
                        <td className="px-4 py-2.5 font-mono text-xs font-semibold text-brand-600">{o.orderNumber}</td>
                        <td className="px-4 py-2.5 text-gray-700">{o.customerId?.name ?? 'Walk-in'}</td>
                        <td className="px-4 py-2.5 text-gray-500 text-xs">{o.items.map(i => `${i.emoji}×${i.qty}`).join('  ')}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">Rs {o.pricing.total}</td>
                        <td className="px-4 py-2.5 text-center">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_STYLE[o.status] ?? ''}`}>{o.status}</span>
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs text-gray-400">
                          {new Date(o.createdAt).toLocaleDateString('en-NP', { day:'numeric', month:'short' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
