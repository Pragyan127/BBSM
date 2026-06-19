import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCart }  from '../context/CartContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useAuth }  from '../context/AuthContext.jsx';
import { api }      from '../lib/api.js';

// ─── Payment method definitions ──────────────────────────────
const PAYMENT_METHODS = [
  {
    id: 'cod',
    name: 'Cash on Delivery',
    desc: 'Pay in cash when your order arrives',
    logo: <CodLogo />,
    border:  'border-gray-200',
    active:  'border-gray-500 bg-gray-50 shadow-sm',
    badge:   null,
  },
  {
    id: 'esewa',
    name: 'eSewa',
    desc: 'Digital wallet — fast & secure',
    logo: <EsewaLogo />,
    border:  'border-green-100',
    active:  'border-green-500 bg-green-50/60 shadow-sm',
    badge:   { text: 'Live', cls: 'bg-green-100 text-green-700' },
  },
  {
    id: 'khalti',
    name: 'Khalti',
    desc: 'Pay with Khalti digital wallet',
    logo: <KhaltiLogo />,
    border:  'border-purple-100',
    active:  'border-purple-500 bg-purple-50/60 shadow-sm',
    badge:   { text: 'Live', cls: 'bg-purple-100 text-purple-700' },
  },
  {
    id: 'fonepay',
    name: 'FonePay',
    desc: 'Pay via any bank using FonePay QR',
    logo: <FonePayLogo />,
    border:  'border-orange-100',
    active:  'border-orange-500 bg-orange-50/60 shadow-sm',
    badge:   { text: 'Live', cls: 'bg-orange-100 text-orange-700' },
  },
];

// ─── Inline brand logos ───────────────────────────────────────
function CodLogo() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
      <span className="text-xl">💵</span>
    </div>
  );
}
function EsewaLogo() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500">
      <span className="text-lg font-black text-white leading-none">e</span>
    </div>
  );
}
function KhaltiLogo() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5C2D91]">
      <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="16" fill="#5C2D91"/>
        <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle"
          fill="white" fontSize="13" fontWeight="900" fontFamily="sans-serif">K</text>
      </svg>
    </div>
  );
}
function FonePayLogo() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500">
      <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="8" fill="#F97316"/>
        <text x="50%" y="55%" textAnchor="middle" dominantBaseline="middle"
          fill="white" fontSize="11" fontWeight="900" fontFamily="sans-serif">FP</text>
      </svg>
    </div>
  );
}

// ─── Gateway redirect overlay ─────────────────────────────────
function RedirectOverlay({ gateway }) {
  const META = {
    esewa:   { color: 'bg-green-500',  label: 'eSewa',   spinner: 'border-green-200 border-t-white' },
    khalti:  { color: 'bg-[#5C2D91]', label: 'Khalti',  spinner: 'border-purple-200 border-t-white' },
    fonepay: { color: 'bg-orange-500', label: 'FonePay', spinner: 'border-orange-200 border-t-white' },
  };
  const m = META[gateway] ?? META.esewa;
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-white/95 backdrop-blur-sm">
      <div className={`flex h-20 w-20 items-center justify-center rounded-2xl ${m.color} shadow-xl`}>
        <span className="text-3xl font-black text-white">{m.label[0]}</span>
      </div>
      <div className="text-center">
        <p className="text-lg font-bold text-gray-800">Redirecting to {m.label}</p>
        <p className="mt-1 text-sm text-gray-400">Please wait, do not close this window…</p>
      </div>
      <div className={`h-10 w-10 animate-spin rounded-full border-4 ${m.spinner}`} />
      <div className="mt-2 flex items-center gap-2 rounded-full border bg-gray-50 px-4 py-1.5">
        <span className="h-2 w-2 rounded-full bg-green-400" />
        <span className="text-xs text-gray-500">256-bit SSL Encrypted</span>
      </div>
    </div>
  );
}

// ─── COD success screen ───────────────────────────────────────
function OrderSuccess({ order, grandTotal }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="rounded-3xl bg-white shadow-2xl overflow-hidden">
          {/* Green header */}
          <div className="bg-gradient-to-r from-green-500 to-emerald-500 px-8 py-10 text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white/20">
              <span className="text-4xl">🎉</span>
            </div>
            <h1 className="text-2xl font-black text-white">Order Placed!</h1>
            <p className="mt-1 text-green-100 text-sm">Your order has been received</p>
          </div>

          <div className="px-8 py-6 space-y-4">
            {/* Order number */}
            <div className="rounded-2xl border-2 border-dashed border-gray-200 p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">Order Number</p>
              <p className="text-2xl font-black text-brand-600">{order?.orderNumber}</p>
            </div>

            {/* Details */}
            <div className="rounded-xl bg-gray-50 p-4 space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Payment Method</span>
                <span className="font-semibold">💵 Cash on Delivery</span>
              </div>
              <div className="flex justify-between font-bold text-gray-900 border-t border-gray-200 pt-2">
                <span>Amount to Pay</span>
                <span>Rs {grandTotal}</span>
              </div>
            </div>

            <p className="text-center text-xs text-gray-400">
              Our store team will confirm your order shortly. Have the cash ready on delivery.
            </p>

            <div className="flex flex-col gap-2.5 pt-2">
              <Link to="/orders"
                className="block rounded-xl bg-brand-600 py-3.5 text-center text-sm font-bold text-white hover:bg-brand-700 transition-colors">
                Track My Orders
              </Link>
              <Link to="/"
                className="block rounded-xl border py-3 text-center text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main CartPage ────────────────────────────────────────────
export default function CartPage() {
  const { items, updateQty, removeFromCart, clearCart, total, count } = useCart();
  const { selectedStore } = useStore();
  const { user } = useAuth();

  const [step, setStep]         = useState('cart'); // cart | checkout | success
  const [payMethod, setPayMethod] = useState('cod');
  const [placing, setPlacing]   = useState(false);
  const [redirecting, setRedirecting] = useState(null); // null | 'esewa' | 'khalti' | 'fonepay'
  const [error, setError]       = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  const [delivery, setDelivery] = useState({
    name:    user?.name  ?? '',
    phone:   user?.phone ?? '',
    address: '',
    city:    selectedStore?.city ?? '',
    notes:   '',
  });

  const gatewayFormRef = useRef(null);
  const [gatewayFormData, setGatewayFormData] = useState(null); // { paymentUrl, fields }

  const deliveryFee = total >= 2000 ? 0 : 100;
  const grandTotal  = total + deliveryFee;

  // Auto-submit gateway form once data is ready
  useEffect(() => {
    if (gatewayFormData && gatewayFormRef.current) {
      gatewayFormRef.current.submit();
    }
  }, [gatewayFormData]);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!selectedStore) { setError('Please select a store first.'); return; }
    if (!delivery.address.trim()) { setError('Delivery address is required.'); return; }

    setPlacing(true);
    setError('');
    try {
      // Step 1 — create the order
      const { data } = await api.post('/orders', {
        storeId:       selectedStore._id,
        items:         items.map((i) => ({ productId: i._id, name: i.name, emoji: i.emoji, sku: i.sku, price: i.price, qty: i.qty })),
        delivery,
        paymentMethod: payMethod,
        cartId:        `cart-${user._id}-${Date.now()}`,
      });

      const createdOrder = data.data.order;
      clearCart();

      // Step 2 — redirect to payment gateway if not COD
      if (payMethod === 'esewa') {
        const { data: pd } = await api.post('/payments/esewa/initiate', { orderId: createdOrder._id });
        setRedirecting('esewa');
        setGatewayFormData(pd.data);
        return;
      }

      if (payMethod === 'khalti') {
        const { data: pd } = await api.post('/payments/khalti/initiate', { orderId: createdOrder._id });
        setRedirecting('khalti');
        // Khalti returns a payment_url — redirect directly
        window.location.href = pd.data.payment_url;
        return;
      }

      if (payMethod === 'fonepay') {
        const { data: pd } = await api.post('/payments/fonepay/initiate', { orderId: createdOrder._id });
        setRedirecting('fonepay');
        setGatewayFormData(pd.data);
        return;
      }

      // COD
      setPlacedOrder(createdOrder);
      setStep('success');
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to place order. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  // ── Redirect overlay ──
  if (redirecting) {
    return (
      <>
        <RedirectOverlay gateway={redirecting} />
        {gatewayFormData && (
          <form ref={gatewayFormRef} method="POST" action={gatewayFormData.paymentUrl} className="hidden">
            {Object.entries(gatewayFormData.fields).map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
          </form>
        )}
      </>
    );
  }

  // ── COD success ──
  if (step === 'success') return <OrderSuccess order={placedOrder} grandTotal={grandTotal} />;

  // ── Empty cart ──
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4 p-4">
        <div className="text-7xl">🛒</div>
        <h2 className="text-xl font-bold text-gray-700">Your cart is empty</h2>
        <p className="text-gray-400 text-sm">Add some groceries and come back!</p>
        <Link to="/" className="rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white hover:bg-brand-700">
          Start Shopping
        </Link>
      </div>
    );
  }

  // ── Main cart / checkout ──
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b bg-white px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-brand-600 hover:underline text-sm">← Back</Link>
            <h1 className="text-lg font-bold text-gray-800">
              {step === 'cart' ? `My Cart (${count} item${count !== 1 ? 's' : ''})` : 'Checkout'}
            </h1>
          </div>
          {/* Progress indicator */}
          <div className="hidden sm:flex items-center gap-1 text-xs">
            <span className={`rounded-full px-3 py-1 font-semibold ${step === 'cart' ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-400'}`}>1 Cart</span>
            <span className="text-gray-300">›</span>
            <span className={`rounded-full px-3 py-1 font-semibold ${step === 'checkout' ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-400'}`}>2 Checkout</span>
            <span className="text-gray-300">›</span>
            <span className="rounded-full px-3 py-1 font-semibold bg-gray-100 text-gray-400">3 Payment</span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── LEFT ── */}
        <div className="lg:col-span-2 space-y-4">

          {step === 'cart' ? (
            <>
              {selectedStore && (
                <div className="flex items-center gap-2 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-700">
                  <span>📍</span>
                  <span>Delivering from <strong>{selectedStore.name.replace('Bhat-Bhateni ', '')}</strong>, {selectedStore.city}</span>
                </div>
              )}

              <div className="rounded-2xl border bg-white shadow-sm overflow-hidden">
                {items.map((item, idx) => (
                  <div key={item._id}
                    className={`flex items-center gap-4 p-4 transition-colors hover:bg-gray-50/60 ${idx < items.length - 1 ? 'border-b border-gray-50' : ''}`}>
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-3xl">
                      {item.emoji ?? '🛒'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-800 truncate text-sm">{item.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{item.unit}</p>
                      <p className="text-sm font-bold text-brand-600 mt-0.5">Rs {item.price}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center rounded-lg border-2 border-brand-500">
                        <button onClick={() => updateQty(item._id, item.qty - 1)}
                          className="px-2.5 py-1 text-lg font-bold text-brand-600 hover:bg-brand-50">−</button>
                        <span className="min-w-[28px] text-center text-sm font-bold text-brand-700">{item.qty}</span>
                        <button onClick={() => updateQty(item._id, item.qty + 1)}
                          className="px-2.5 py-1 text-lg font-bold text-brand-600 hover:bg-brand-50">+</button>
                      </div>
                      <button onClick={() => removeFromCart(item._id)}
                        className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-gray-300 hover:bg-red-50 hover:text-red-400 transition-colors">
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            /* ── CHECKOUT FORM ── */
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
              {error && (
                <div className="flex items-start gap-3 rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-600">
                  <span className="mt-0.5 shrink-0">⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              {/* Delivery details */}
              <div className="rounded-2xl border bg-white shadow-sm p-5 space-y-4">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-base">📦</span>
                  <h2 className="font-bold text-gray-800">Delivery Details</h2>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key:'name',    label:'Full Name *',       span:false, req:true,  ph:'' },
                    { key:'phone',   label:'Phone Number *',    span:false, req:true,  ph:'' },
                    { key:'address', label:'Street Address *',  span:true,  req:true,  ph:'House no., tole, street…' },
                    { key:'city',    label:'City',              span:false, req:false, ph:'' },
                    { key:'notes',   label:'Delivery Notes',    span:false, req:false, ph:'Leave at gate, call on arrival…' },
                  ].map(({ key, label, span, req, ph }) => (
                    <div key={key} className={span ? 'col-span-2' : ''}>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">{label}</label>
                      <input
                        value={delivery[key]}
                        onChange={(e) => setDelivery({ ...delivery, [key]: e.target.value })}
                        required={req}
                        placeholder={ph}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* ── PAYMENT METHOD ── */}
              <div className="rounded-2xl border bg-white shadow-sm p-5 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-base">💳</span>
                  <h2 className="font-bold text-gray-800">Payment Method</h2>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {PAYMENT_METHODS.map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPayMethod(pm.id)}
                      className={`flex w-full items-center gap-4 rounded-xl border-2 p-3.5 text-left transition-all duration-150 ${
                        payMethod === pm.id ? pm.active : `${pm.border} hover:bg-gray-50/80`
                      }`}
                    >
                      {/* Selected indicator */}
                      <div className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                        payMethod === pm.id ? 'border-current bg-current' : 'border-gray-300'
                      }`}>
                        {payMethod === pm.id && <span className="h-2 w-2 rounded-full bg-white" />}
                      </div>

                      {pm.logo}

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800">{pm.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{pm.desc}</p>
                      </div>

                      {pm.badge && (
                        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${pm.badge.cls}`}>
                          {pm.badge.text}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Security note */}
                <div className="flex items-center justify-center gap-2 pt-1">
                  <span className="text-gray-300 text-xs">🔒</span>
                  <p className="text-[11px] text-gray-400">All transactions are encrypted with 256-bit SSL</p>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* ── RIGHT: Order Summary ── */}
        <div className="space-y-4">
          <div className="rounded-2xl border bg-white shadow-sm p-5 sticky top-20">
            <h2 className="font-bold text-gray-800 mb-4">Order Summary</h2>

            {/* Item list preview */}
            <div className="space-y-2 mb-4">
              {items.slice(0, 3).map((item) => (
                <div key={item._id} className="flex items-center justify-between text-xs text-gray-600">
                  <span className="truncate max-w-[150px]">{item.emoji} {item.name} ×{item.qty}</span>
                  <span className="font-medium shrink-0 ml-2">Rs {item.price * item.qty}</span>
                </div>
              ))}
              {items.length > 3 && (
                <p className="text-xs text-gray-400">+{items.length - 3} more items…</p>
              )}
            </div>

            {/* Pricing */}
            <div className="space-y-2 text-sm border-t pt-3">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal ({count} item{count !== 1 ? 's' : ''})</span>
                <span>Rs {total}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery</span>
                {deliveryFee === 0
                  ? <span className="font-semibold text-green-600">FREE</span>
                  : <span>Rs {deliveryFee}</span>
                }
              </div>
              {deliveryFee > 0 && (
                <p className="text-[11px] text-green-600 bg-green-50 rounded-lg px-2 py-1">
                  🎁 Free delivery on orders above Rs 2,000
                </p>
              )}
              <div className="flex justify-between font-black text-gray-900 border-t pt-3 text-base">
                <span>Total</span>
                <span>Rs {grandTotal}</span>
              </div>
            </div>

            {/* CTA */}
            {step === 'cart' ? (
              <button
                onClick={() => setStep('checkout')}
                className="mt-5 w-full rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-white hover:bg-brand-700 transition-colors shadow-sm"
              >
                Proceed to Checkout →
              </button>
            ) : (
              <div className="mt-5 space-y-2">
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={placing}
                  className="w-full rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60 transition-colors shadow-sm"
                >
                  {placing
                    ? <span className="flex items-center justify-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Processing…
                      </span>
                    : `Pay Rs ${grandTotal} →`
                  }
                </button>
                <button
                  onClick={() => setStep('cart')}
                  className="w-full rounded-xl border py-2.5 text-sm text-gray-500 hover:bg-gray-50 transition-colors"
                >
                  ← Edit Cart
                </button>
              </div>
            )}

            {/* Trust badges */}
            <div className="mt-4 flex items-center justify-center gap-4 border-t pt-4">
              {['🔒 Secure', '✅ Trusted', '🇳🇵 Nepal'].map((b) => (
                <span key={b} className="text-[10px] text-gray-400">{b}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
