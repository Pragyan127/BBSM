import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api }  from '../lib/api.js';
import { useOrderSocket } from '../hooks/useSocket.js';

const STATUS_STYLE = {
  pending:   { pill: 'bg-yellow-100 text-yellow-700',  dot: 'bg-yellow-400',  step: 0 },
  confirmed: { pill: 'bg-blue-100 text-blue-700',      dot: 'bg-blue-400',    step: 1 },
  packed:    { pill: 'bg-purple-100 text-purple-700',   dot: 'bg-purple-400',  step: 2 },
  shipped:   { pill: 'bg-indigo-100 text-indigo-700',   dot: 'bg-indigo-400',  step: 3 },
  delivered: { pill: 'bg-green-100 text-green-700',     dot: 'bg-green-500',   step: 4 },
  cancelled: { pill: 'bg-red-100 text-red-600',         dot: 'bg-red-400',     step: -1 },
};

const PAY_LABEL = { cod: '💵 COD', esewa: '🟢 eSewa', khalti: '🟣 Khalti', fonepay: '🟠 FonePay' };
const STEPS     = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

function StatusTracker({ status }) {
  if (status === 'cancelled') {
    return (
      <div className="mt-2 flex items-center gap-1.5 text-xs text-red-500">
        <span className="h-2 w-2 rounded-full bg-red-400" />
        Order cancelled
      </div>
    );
  }
  const cur = STATUS_STYLE[status]?.step ?? 0;
  return (
    <div className="mt-3 flex items-center gap-0">
      {STEPS.map((s, i) => (
        <React.Fragment key={s}>
          <div className="flex flex-col items-center shrink-0">
            <div className={`h-3 w-3 rounded-full border-2 transition-colors ${
              i < cur  ? 'border-brand-500 bg-brand-500' :
              i === cur ? 'border-brand-500 bg-white'     : 'border-gray-200 bg-white'
            }`}>
              {i < cur && <span className="flex h-full w-full items-center justify-center text-white" style={{ fontSize: 8 }}>✓</span>}
            </div>
            <span className={`mt-0.5 text-[9px] font-medium leading-tight ${i <= cur ? 'text-brand-600' : 'text-gray-300'}`}>
              {s}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`mb-3.5 h-0.5 flex-1 mx-0.5 transition-colors ${i < cur ? 'bg-brand-400' : 'bg-gray-100'}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// Retry payment button for gateway orders that haven't been paid
function RetryPaymentButton({ order }) {
  const [loading, setLoading] = useState(false);
  const formRef = useRef(null);
  const [formData, setFormData] = useState(null);

  // Auto-submit form (eSewa/FonePay)
  useEffect(() => {
    if (formData && formRef.current) formRef.current.submit();
  }, [formData]);

  const retry = async () => {
    setLoading(true);
    try {
      if (order.payment.method === 'esewa') {
        const { data } = await api.post('/payments/esewa/initiate', { orderId: order._id });
        setFormData(data.data);
      } else if (order.payment.method === 'khalti') {
        const { data } = await api.post('/payments/khalti/initiate', { orderId: order._id });
        window.location.href = data.data.payment_url;
      } else if (order.payment.method === 'fonepay') {
        const { data } = await api.post('/payments/fonepay/initiate', { orderId: order._id });
        setFormData(data.data);
      }
    } catch (e) {
      alert(e.response?.data?.message ?? 'Failed to initiate payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={retry}
        disabled={loading}
        className="flex items-center gap-1.5 rounded-lg bg-orange-50 border border-orange-200 px-3 py-1.5 text-xs font-semibold text-orange-600 hover:bg-orange-100 disabled:opacity-50 transition-colors"
      >
        {loading ? (
          <><span className="h-3 w-3 animate-spin rounded-full border-2 border-orange-300 border-t-orange-600" /> Initiating…</>
        ) : (
          <>💳 Complete Payment</>
        )}
      </button>
      {formData && (
        <form ref={formRef} method="POST" action={formData.paymentUrl} className="hidden">
          {Object.entries(formData.fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
        </form>
      )}
    </>
  );
}

// Need useRef here — hoist it outside component
const { useRef } = React;

export default function OrdersPage() {
  const [orders, setOrders]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [cancelling, setCancelling] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      const { data } = await api.get('/orders');
      setOrders(data.data.orders);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  useOrderSocket(useCallback((updated) => {
    setOrders((prev) => prev.map((o) => o._id === updated._id ? { ...o, ...updated } : o));
  }, []));

  const cancelOrder = async (orderId) => {
    if (!window.confirm('Cancel this order?')) return;
    setCancelling(orderId);
    try {
      await api.post(`/orders/${orderId}/cancel`, { reason: 'Cancelled by customer' });
      fetchOrders();
    } finally { setCancelling(null); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b bg-white px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Link to="/" className="text-brand-600 hover:underline text-sm">← Home</Link>
          <h1 className="text-lg font-bold text-gray-800">My Orders</h1>
          {!loading && orders.length > 0 && (
            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-500">{orders.length} orders</span>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-6 space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-2xl bg-white border h-36" />
          ))
        ) : orders.length === 0 ? (
          <div className="rounded-2xl bg-white border p-16 text-center">
            <div className="text-5xl mb-3">📦</div>
            <p className="font-semibold text-gray-700 mb-1">No orders yet</p>
            <p className="text-sm text-gray-400 mb-5">Your order history will appear here.</p>
            <Link to="/" className="inline-block rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
              Start Shopping
            </Link>
          </div>
        ) : orders.map((order) => {
          const ss = STATUS_STYLE[order.status] ?? STATUS_STYLE.pending;
          const needsPayment = order.payment.method !== 'cod'
            && order.payment.status !== 'paid'
            && !['cancelled', 'delivered'].includes(order.status);

          return (
            <div key={order._id} className="rounded-2xl border bg-white shadow-sm overflow-hidden transition-shadow hover:shadow-md">

              {/* Header row */}
              <div className="flex items-center justify-between border-b px-5 py-3 bg-gray-50/60">
                <div className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${ss.dot}`} />
                  <span className="font-black text-gray-800 text-sm tracking-wide">{order.orderNumber}</span>
                  <span className="text-xs text-gray-400 hidden sm:inline">
                    {new Date(order.createdAt).toLocaleDateString('en-NP', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ss.pill}`}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                  <span className="text-sm font-bold text-gray-800">Rs {order.pricing.total}</span>
                </div>
              </div>

              <div className="px-5 py-4 space-y-3">
                {/* Payment pending alert */}
                {needsPayment && (
                  <div className="flex items-center justify-between rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5">
                    <div>
                      <p className="text-xs font-bold text-orange-700">Payment Pending</p>
                      <p className="text-[11px] text-orange-500 mt-0.5">Complete your {PAY_LABEL[order.payment.method]} payment to confirm the order.</p>
                    </div>
                    <RetryPaymentButton order={order} />
                  </div>
                )}

                {/* Items */}
                <div className="flex flex-wrap gap-2">
                  {order.items.map((item) => (
                    <div key={item.productId} className="flex items-center gap-1.5 rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs">
                      <span>{item.emoji}</span>
                      <span className="font-medium text-gray-700 max-w-[100px] truncate">{item.name}</span>
                      <span className="text-gray-400">×{item.qty}</span>
                    </div>
                  ))}
                </div>

                {/* Status tracker */}
                <StatusTracker status={order.status} />

                {/* Footer */}
                <div className="flex items-center justify-between pt-1 border-t border-gray-50">
                  <div className="flex items-center gap-2 text-[11px] text-gray-400 flex-wrap">
                    <span>📍 {order.storeId?.name?.replace('Bhat-Bhateni ', '') ?? 'Store'}</span>
                    <span>·</span>
                    <span>{PAY_LABEL[order.payment.method] ?? order.payment.method}</span>
                    <span>·</span>
                    <span className={order.payment.status === 'paid' ? 'text-green-600 font-semibold' : 'text-orange-500'}>
                      {order.payment.status === 'paid' ? '✅ Paid' : '⏳ Pending payment'}
                    </span>
                  </div>
                  {['pending'].includes(order.status) && (
                    <button
                      onClick={() => cancelOrder(order._id)}
                      disabled={cancelling === order._id}
                      className="shrink-0 text-[11px] text-red-400 hover:text-red-600 hover:underline disabled:opacity-50"
                    >
                      {cancelling === order._id ? 'Cancelling…' : 'Cancel'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
