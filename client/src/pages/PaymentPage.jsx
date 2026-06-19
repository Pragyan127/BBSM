/**
 * PaymentPage — universal payment callback handler
 *
 * /payment/esewa   → eSewa  callback  (?data=<base64>)
 * /payment/khalti  → Khalti callback  (?pidx=...&status=...&purchase_order_id=...)
 * /payment/fonepay → FonePay callback (?PRN=...&RC=...&BID=...&DV=...)
 * /payment/failure → generic failure screen
 */
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';

// ─── Gateway metadata ─────────────────────────────────────────
const GATEWAY = {
  esewa: {
    name:    'eSewa',
    color:   'from-green-500 to-emerald-600',
    bg:      'bg-green-500',
    ring:    'ring-green-300',
    spinner: 'border-green-200 border-t-green-600',
    logo:    <EsewaIcon />,
  },
  khalti: {
    name:    'Khalti',
    color:   'from-purple-600 to-violet-700',
    bg:      'bg-[#5C2D91]',
    ring:    'ring-purple-300',
    spinner: 'border-purple-200 border-t-purple-600',
    logo:    <KhaltiIcon />,
  },
  fonepay: {
    name:    'FonePay',
    color:   'from-orange-500 to-amber-500',
    bg:      'bg-orange-500',
    ring:    'ring-orange-300',
    spinner: 'border-orange-200 border-t-orange-600',
    logo:    <FonePayIcon />,
  },
  failure: {
    name:    'Payment',
    color:   'from-red-500 to-rose-600',
    bg:      'bg-red-500',
    ring:    'ring-red-300',
    spinner: 'border-red-200 border-t-red-600',
    logo:    <span className="text-3xl">❌</span>,
  },
};

// ─── Brand icons ──────────────────────────────────────────────
function EsewaIcon() {
  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg">
      <span className="text-3xl font-black text-green-500">e</span>
    </div>
  );
}
function KhaltiIcon() {
  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg">
      <span className="text-2xl font-black text-[#5C2D91]">K</span>
    </div>
  );
}
function FonePayIcon() {
  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg">
      <span className="text-xl font-black text-orange-500">FP</span>
    </div>
  );
}

// ─── Loading screen ───────────────────────────────────────────
function LoadingScreen({ gateway }) {
  const g = GATEWAY[gateway] ?? GATEWAY.esewa;
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-6 p-4">
      <div className="relative">
        <div className={`h-24 w-24 animate-spin rounded-full border-4 ${g.spinner}`} />
        <div className="absolute inset-0 flex items-center justify-center">
          {g.logo}
        </div>
      </div>
      <div className="text-center">
        <h2 className="text-xl font-bold text-gray-800">Verifying Payment</h2>
        <p className="mt-1 text-sm text-gray-400">Confirming with {g.name}…</p>
      </div>
      <div className="flex items-center gap-2 rounded-full border bg-white px-5 py-2 shadow-sm">
        <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
        <span className="text-xs text-gray-500">Secure connection active</span>
      </div>
    </div>
  );
}

// ─── Success screen ───────────────────────────────────────────
function SuccessScreen({ gateway, order }) {
  const g = GATEWAY[gateway] ?? GATEWAY.esewa;
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="rounded-3xl bg-white shadow-2xl overflow-hidden">

          {/* Gradient header */}
          <div className={`bg-gradient-to-br ${g.color} px-8 py-10 text-center`}>
            <div className={`mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full ring-4 ${g.ring} bg-white/20`}>
              <span className="text-4xl">✅</span>
            </div>
            <h1 className="text-2xl font-black text-white">Payment Successful!</h1>
            <p className="mt-1 text-white/80 text-sm">Paid via {g.name}</p>
          </div>

          <div className="px-8 py-6 space-y-5">

            {/* Order number */}
            {order && (
              <div className="rounded-2xl border-2 border-dashed border-gray-200 p-4 text-center">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">
                  Order Confirmed
                </p>
                <p className="text-2xl font-black text-brand-600">{order.orderNumber}</p>
                {order.total && (
                  <p className="mt-1 text-sm font-semibold text-gray-500">Rs {order.total} paid</p>
                )}
              </div>
            )}

            {/* Status timeline */}
            <div className="rounded-xl bg-gray-50 p-4 space-y-3">
              {[
                { icon: '✅', text: 'Payment received', done: true },
                { icon: '📦', text: 'Order confirmed — store is packing', done: true },
                { icon: '🚚', text: 'Out for delivery',  done: false },
                { icon: '🏠', text: 'Delivered to you',  done: false },
              ].map((s, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className={`text-base ${s.done ? 'opacity-100' : 'opacity-30'}`}>{s.icon}</span>
                  <span className={`text-sm ${s.done ? 'font-semibold text-gray-800' : 'text-gray-400'}`}>{s.text}</span>
                  {s.done && <span className="ml-auto text-[10px] font-bold text-green-600 bg-green-50 rounded px-2 py-0.5">Done</span>}
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2.5">
              <Link to="/orders"
                className="block rounded-xl bg-brand-600 py-3.5 text-center text-sm font-bold text-white hover:bg-brand-700 transition-colors">
                Track My Order →
              </Link>
              <Link to="/"
                className="block rounded-xl border py-3 text-center text-sm font-semibold text-gray-500 hover:bg-gray-50 transition-colors">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Failure / error screen ───────────────────────────────────
function FailureScreen({ message, gateway }) {
  const navigate = useNavigate();
  const g        = GATEWAY[gateway] ?? GATEWAY.failure;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="rounded-3xl bg-white shadow-2xl overflow-hidden">

          <div className="bg-gradient-to-br from-red-500 to-rose-600 px-8 py-10 text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full ring-4 ring-red-300 bg-white/20">
              <span className="text-4xl">❌</span>
            </div>
            <h1 className="text-2xl font-black text-white">Payment Failed</h1>
            <p className="mt-1 text-red-100 text-sm">
              {gateway !== 'failure' ? `Something went wrong with ${g.name}` : 'Transaction was cancelled or declined'}
            </p>
          </div>

          <div className="px-8 py-6 space-y-5">
            {message && (
              <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
                {message}
              </div>
            )}

            <div className="rounded-xl bg-gray-50 p-4 space-y-2 text-sm text-gray-500">
              <p className="font-semibold text-gray-700">What happened?</p>
              <ul className="space-y-1 list-disc list-inside text-xs">
                <li>Payment was cancelled or timed out</li>
                <li>Insufficient balance in your wallet</li>
                <li>Bank declined the transaction</li>
              </ul>
              <p className="text-xs text-gray-400 pt-1">
                Your order has been saved. You can retry payment from your orders page.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button onClick={() => navigate(-1)}
                className="rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-white hover:bg-brand-700 transition-colors">
                ← Try Again
              </button>
              <Link to="/orders"
                className="block rounded-xl border py-3 text-center text-sm font-semibold text-gray-500 hover:bg-gray-50 transition-colors">
                View My Orders
              </Link>
              <Link to="/"
                className="block text-center text-xs text-gray-400 hover:text-brand-600 pt-1">
                Return to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────
export default function PaymentPage({ gateway }) {
  const [searchParams]       = useSearchParams();
  const [state, setState]    = useState('loading'); // loading | success | error
  const [order, setOrder]    = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (gateway === 'failure') {
      setState('error');
      setErrorMsg('Your payment was cancelled or the transaction failed.');
      return;
    }

    verify();
  }, [gateway]); // eslint-disable-line

  const verify = async () => {
    try {
      let res;

      if (gateway === 'esewa') {
        // eSewa passes ?data=<base64>
        const data = searchParams.get('data');
        if (!data) throw new Error('Missing eSewa response data');
        const { data: r } = await api.get(`/payments/esewa/verify?data=${encodeURIComponent(data)}`);
        res = r.data.order;
      }

      else if (gateway === 'khalti') {
        // Khalti passes ?pidx=...&status=...&purchase_order_id=...
        const pidx   = searchParams.get('pidx');
        const status = searchParams.get('status');
        if (!pidx) throw new Error('Missing Khalti pidx');
        const params = new URLSearchParams({ pidx, status: status ?? '' });
        const { data: r } = await api.get(`/payments/khalti/verify?${params}`);
        res = r.data.order;
      }

      else if (gateway === 'fonepay') {
        // FonePay passes ?PRN=...&BID=...&RC=...&DV=...
        const PRN = searchParams.get('PRN') ?? '';
        const BID = searchParams.get('BID') ?? '';
        const INI = searchParams.get('INI') ?? '';
        const AMT = searchParams.get('P_AMT') ?? searchParams.get('AMT') ?? '';
        const RC  = searchParams.get('RC')  ?? '';
        const DV  = searchParams.get('DV')  ?? '';
        if (!PRN) throw new Error('Missing FonePay PRN');
        const params = new URLSearchParams({ PRN, BID, INI, P_AMT: AMT, RC, DV });
        const { data: r } = await api.get(`/payments/fonepay/verify?${params}`);
        res = r.data.order;
      }

      setOrder(res);
      setState('success');
    } catch (e) {
      setState('error');
      setErrorMsg(e.response?.data?.message ?? e.message ?? 'Payment verification failed. Please contact support.');
    }
  };

  if (state === 'loading') return <LoadingScreen gateway={gateway} />;
  if (state === 'success') return <SuccessScreen gateway={gateway} order={order} />;
  return <FailureScreen message={errorMsg} gateway={gateway} />;
}
