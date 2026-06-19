/**
 * Email templates & helpers for BBSM transactional emails.
 * All functions are fire-and-forget — they never throw.
 */
import { sendMail } from '../config/email.js';

// ── Shared brand header / footer ──────────────────────────────────

const BRAND_COLOR  = '#4f46e5'; // indigo-600
const BRAND_LIGHT  = '#eef2ff'; // indigo-50
const LOGO_EMOJI   = '🛒';

function layout(body) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>BBSM</title>
  <style>
    body { margin:0; padding:0; background:#f9fafb; font-family:'Segoe UI',Arial,sans-serif; color:#111827; }
    a    { color:${BRAND_COLOR}; }
  </style>
</head>
<body>
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;padding:32px 0">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.06)">

        <!-- Header -->
        <tr>
          <td style="background:${BRAND_COLOR};padding:28px 40px;text-align:center">
            <span style="font-size:36px">${LOGO_EMOJI}</span>
            <h1 style="color:#fff;margin:8px 0 0;font-size:22px;font-weight:900;letter-spacing:-0.5px">
              Bhat-Bhateni Supermarket
            </h1>
            <p style="color:#c7d2fe;margin:4px 0 0;font-size:13px">Nepal's Largest Supermarket</p>
          </td>
        </tr>

        <!-- Body -->
        <tr><td style="padding:36px 40px">${body}</td></tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f3f4f6;padding:20px 40px;text-align:center;font-size:12px;color:#9ca3af">
            © ${new Date().getFullYear()} Bhat-Bhateni Supermarket Pvt. Ltd. · Kathmandu, Nepal<br/>
            <a href="#">Unsubscribe</a> · <a href="#">Privacy Policy</a>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function btn(href, label, color = BRAND_COLOR) {
  return `<a href="${href}"
    style="display:inline-block;background:${color};color:#fff;padding:13px 28px;
           border-radius:10px;font-weight:700;font-size:14px;text-decoration:none;
           margin-top:20px">${label}</a>`;
}

function orderItemsTable(items) {
  const rows = items.map((it) => `
    <tr style="border-bottom:1px solid #f3f4f6">
      <td style="padding:10px 0;font-size:14px">${it.emoji ?? '🛒'} ${it.name}</td>
      <td style="padding:10px 0;font-size:14px;text-align:center;color:#6b7280">×${it.qty}</td>
      <td style="padding:10px 0;font-size:14px;text-align:right;font-weight:600">Rs ${it.subtotal}</td>
    </tr>`).join('');

  return `
    <table width="100%" cellpadding="0" cellspacing="0"
           style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;margin:20px 0">
      <thead>
        <tr style="background:#f9fafb">
          <th style="padding:10px 12px;text-align:left;font-size:12px;color:#6b7280;font-weight:600;text-transform:uppercase">Item</th>
          <th style="padding:10px 12px;text-align:center;font-size:12px;color:#6b7280;font-weight:600">Qty</th>
          <th style="padding:10px 12px;text-align:right;font-size:12px;color:#6b7280;font-weight:600">Total</th>
        </tr>
      </thead>
      <tbody style="padding:0 12px">${rows}</tbody>
    </table>`;
}

function pricingBlock(pricing) {
  const rows = [
    ['Subtotal',  `Rs ${pricing.subtotal}`],
    ['Delivery',  pricing.delivery === 0 ? '<span style="color:#10b981;font-weight:700">FREE</span>' : `Rs ${pricing.delivery}`],
    ...(pricing.discount > 0 ? [['Discount', `-Rs ${pricing.discount}`]] : []),
  ];
  const rowHtml = rows.map(([l, v]) => `
    <tr>
      <td style="padding:5px 0;font-size:14px;color:#6b7280">${l}</td>
      <td style="padding:5px 0;font-size:14px;text-align:right">${v}</td>
    </tr>`).join('');

  return `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">
      ${rowHtml}
      <tr style="border-top:2px solid #e5e7eb">
        <td style="padding:10px 0;font-size:16px;font-weight:900;color:#111827">Total</td>
        <td style="padding:10px 0;font-size:16px;font-weight:900;color:${BRAND_COLOR};text-align:right">Rs ${pricing.total}</td>
      </tr>
    </table>`;
}

// ── Templates ─────────────────────────────────────────────────────

/**
 * Sent immediately after a customer places an order.
 */
export async function sendOrderConfirmation(order, user) {
  const payLabel = { cod: '💵 Cash on Delivery', esewa: '🟢 eSewa', khalti: '🟣 Khalti', fonepay: '🟠 FonePay' };
  const storeName = order.storeId?.name ?? 'your nearest store';
  const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173';

  const body = `
    <h2 style="margin:0 0 4px;font-size:22px;font-weight:900;color:#111827">Order Confirmed! 🎉</h2>
    <p style="color:#6b7280;margin:0 0 24px;font-size:14px">
      Hi <strong>${user.name}</strong>, your order has been received and is being prepared.
    </p>

    <div style="background:${BRAND_LIGHT};border-radius:12px;padding:16px 20px;margin-bottom:24px;text-align:center">
      <p style="margin:0;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:#6366f1">Order Number</p>
      <p style="margin:4px 0 0;font-size:26px;font-weight:900;color:${BRAND_COLOR};letter-spacing:.05em">${order.orderNumber}</p>
    </div>

    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px">
      <tr>
        <td style="width:50%;vertical-align:top">
          <p style="font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;margin:0 0 4px">Store</p>
          <p style="font-size:14px;font-weight:600;color:#111827;margin:0">${storeName}</p>
        </td>
        <td style="width:50%;vertical-align:top;text-align:right">
          <p style="font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;margin:0 0 4px">Payment</p>
          <p style="font-size:14px;font-weight:600;color:#111827;margin:0">${payLabel[order.payment.method] ?? order.payment.method}</p>
        </td>
      </tr>
    </table>

    <h3 style="font-size:14px;font-weight:700;color:#374151;margin:0 0 8px">Items Ordered</h3>
    ${orderItemsTable(order.items)}
    ${pricingBlock(order.pricing)}

    <div style="background:#f0fdf4;border-radius:10px;padding:14px 18px;margin-top:20px;border-left:4px solid #22c55e">
      <p style="margin:0;font-size:13px;color:#166534">
        📍 <strong>Delivering to:</strong> ${order.delivery.address}, ${order.delivery.city}
      </p>
    </div>

    ${btn(`${clientUrl}/orders`, 'Track Your Order')}`;

  return sendMail({
    to:      user.email,
    subject: `✅ Order ${order.orderNumber} confirmed — BBSM`,
    html:    layout(body),
    text:    `Order ${order.orderNumber} confirmed. Total: Rs ${order.pricing.total}. Track at ${clientUrl}/orders`,
  });
}

/**
 * Sent when order status changes (confirmed → packed → shipped → delivered).
 */
export async function sendOrderStatusUpdate(order, user) {
  const STATUS_META = {
    confirmed: { emoji: '✅', label: 'Confirmed',   color: '#10b981', msg: 'Your order has been confirmed by the store team.' },
    packed:    { emoji: '📦', label: 'Packed',       color: '#f59e0b', msg: 'Your order has been packed and is ready for dispatch.' },
    shipped:   { emoji: '🚚', label: 'Out for Delivery', color: '#3b82f6', msg: 'Your order is on its way! Our delivery team is heading to you.' },
    delivered: { emoji: '🎉', label: 'Delivered',    color: '#22c55e', msg: 'Your order has been delivered. Enjoy your groceries!' },
    cancelled: { emoji: '❌', label: 'Cancelled',    color: '#ef4444', msg: 'Your order has been cancelled.' },
  };

  const meta = STATUS_META[order.status] ?? { emoji: 'ℹ️', label: order.status, color: BRAND_COLOR, msg: `Your order status is now: ${order.status}` };
  const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173';

  const body = `
    <div style="text-align:center;margin-bottom:28px">
      <div style="font-size:52px;margin-bottom:12px">${meta.emoji}</div>
      <h2 style="margin:0;font-size:22px;font-weight:900;color:#111827">Order ${meta.label}</h2>
      <p style="margin:8px 0 0;color:#6b7280;font-size:14px">${meta.msg}</p>
    </div>

    <div style="background:${BRAND_LIGHT};border-radius:12px;padding:14px 20px;margin-bottom:20px;text-align:center">
      <p style="margin:0;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:#6366f1">Order Number</p>
      <p style="margin:4px 0 0;font-size:22px;font-weight:900;color:${BRAND_COLOR}">${order.orderNumber}</p>
    </div>

    <p style="font-size:14px;color:#6b7280;text-align:center;margin-bottom:4px">
      Hi <strong>${user.name}</strong>, here's a quick summary:
    </p>
    ${orderItemsTable(order.items)}
    ${pricingBlock(order.pricing)}
    ${btn(`${clientUrl}/orders`, 'View Order Details', meta.color)}`;

  return sendMail({
    to:      user.email,
    subject: `${meta.emoji} Order ${order.orderNumber} — ${meta.label}`,
    html:    layout(body),
    text:    `Order ${order.orderNumber} is now ${meta.label}. Check details at ${clientUrl}/orders`,
  });
}

/**
 * Password reset email with a one-time link.
 */
export async function sendPasswordReset(user, resetToken) {
  const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173';
  const resetUrl  = `${clientUrl}/reset-password?token=${resetToken}`;

  const body = `
    <h2 style="margin:0 0 8px;font-size:22px;font-weight:900;color:#111827">Reset Your Password 🔐</h2>
    <p style="color:#6b7280;font-size:14px;margin:0 0 24px">
      Hi <strong>${user.name}</strong>, we received a request to reset the password for your BBSM account.
      Click the button below to choose a new password.
    </p>

    <div style="background:#fef3c7;border-radius:10px;padding:14px 18px;margin-bottom:24px;border-left:4px solid #f59e0b">
      <p style="margin:0;font-size:13px;color:#92400e">
        ⏰ This link expires in <strong>30 minutes</strong>. If you didn't request a reset, you can safely ignore this email.
      </p>
    </div>

    ${btn(resetUrl, 'Reset My Password', '#ef4444')}

    <p style="font-size:12px;color:#9ca3af;margin-top:24px">
      Or copy and paste this link into your browser:<br/>
      <a href="${resetUrl}" style="word-break:break-all;font-size:11px">${resetUrl}</a>
    </p>`;

  return sendMail({
    to:      user.email,
    subject: '🔐 Reset your BBSM password',
    html:    layout(body),
    text:    `Reset your password: ${resetUrl}  (expires in 30 minutes)`,
  });
}

/**
 * Welcome email after successful registration.
 */
export async function sendWelcome(user) {
  const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173';

  const body = `
    <h2 style="margin:0 0 8px;font-size:24px;font-weight:900;color:#111827">Welcome to BBSM! 🎉</h2>
    <p style="color:#6b7280;font-size:14px;margin:0 0 24px">
      Hi <strong>${user.name}</strong>, your account is all set.
      Start shopping Nepal's largest supermarket — fresh groceries delivered to your door.
    </p>

    <div style="display:flex;gap:16px;margin-bottom:28px">
      ${['⚡ Fast Delivery', '✅ Fresh Guaranteed', '💳 eSewa · Khalti · FonePay', '🔒 Secure Checkout'].map((t) => `
        <div style="background:${BRAND_LIGHT};border-radius:10px;padding:10px 14px;font-size:13px;font-weight:600;color:${BRAND_COLOR};flex:1;text-align:center">${t}</div>
      `).join('')}
    </div>

    ${btn(`${clientUrl}`, 'Start Shopping')}`;

  return sendMail({
    to:      user.email,
    subject: '🎉 Welcome to BBSM Supermarket!',
    html:    layout(body),
    text:    `Welcome to BBSM, ${user.name}! Start shopping at ${clientUrl}`,
  });
}
