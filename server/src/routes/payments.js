/**
 * Payments router — eSewa v2 · Khalti v2 · FonePay
 *
 * eSewa (test)
 *   Merchant code : EPAYTEST
 *   Secret key    : 8gBm/:&EnhH.1/q
 *   Payment URL   : https://rc-epay.esewa.com.np/api/epay/main/v2/form
 *   Verify URL    : https://rc-epay.esewa.com.np/api/epay/transaction/status/
 *
 * Khalti (test)
 *   Public key    : live_public_key_68791341fdd94846a146f0457ff7b455
 *   Secret key    : live_secret_key_68791341fdd94846a146f0457ff7b455
 *   Initiate URL  : https://a.khalti.com/api/v2/epayment/initiate/
 *   Lookup URL    : https://a.khalti.com/api/v2/epayment/lookup/
 *
 * FonePay (test)
 *   Merchant code : env FONEPAY_MERCHANT_CODE
 *   Secret key    : env FONEPAY_SECRET_KEY
 *   API URL       : https://dev.fonepay.com/api/merchant/merchantDetailsForThirdParty
 */
import { Router } from 'express';
import crypto     from 'crypto';
import { authenticate } from '../middleware/authenticate.js';
import { asyncHandler }  from '../utils/asyncHandler.js';
import { Err }           from '../utils/AppError.js';
import { Order }         from '../models/Order.js';

const router = Router();

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// ─────────────────────────────────────────────────────────────
// eSewa v2
// ─────────────────────────────────────────────────────────────
const ESEWA_PRODUCT_CODE = process.env.ESEWA_MERCHANT_ID  || 'EPAYTEST';
const ESEWA_SECRET_KEY   = process.env.ESEWA_SECRET_KEY   || '8gBm/:&EnhH.1/q';
const ESEWA_PAYMENT_URL  = 'https://rc-epay.esewa.com.np/api/epay/main/v2/form';

function esewaSignature(message) {
  return crypto.createHmac('sha256', ESEWA_SECRET_KEY).update(message).digest('base64');
}

// POST /api/payments/esewa/initiate
router.post(
  '/esewa/initiate',
  authenticate,
  asyncHandler(async (req, res) => {
    const { orderId } = req.body;
    if (!orderId) throw Err.badRequest('orderId is required');

    const order = await Order.findById(orderId);
    if (!order) throw Err.notFound('Order not found');
    if (order.customerId.toString() !== req.user._id.toString()) throw Err.forbidden('Not your order');
    if (order.payment.status === 'paid') throw Err.badRequest('Order already paid');

    const amount         = order.pricing.subtotal;
    const deliveryCharge = order.pricing.delivery ?? 0;
    const totalAmount    = order.pricing.total;
    const txnUuid        = `${order._id}-${Date.now()}`;
    const signature      = esewaSignature(
      `total_amount=${totalAmount},transaction_uuid=${txnUuid},product_code=${ESEWA_PRODUCT_CODE}`,
    );

    order.payment.esewaTransactionUuid = txnUuid;
    await order.save();

    res.json({
      success: true,
      data: {
        paymentUrl: ESEWA_PAYMENT_URL,
        fields: {
          amount:                  String(amount),
          tax_amount:              '0',
          total_amount:            String(totalAmount),
          transaction_uuid:        txnUuid,
          product_code:            ESEWA_PRODUCT_CODE,
          product_service_charge:  '0',
          product_delivery_charge: String(deliveryCharge),
          success_url:             `${CLIENT_URL}/payment/esewa`,
          failure_url:             `${CLIENT_URL}/payment/failure`,
          signed_field_names:      'total_amount,transaction_uuid,product_code',
          signature,
        },
      },
    });
  }),
);

// GET /api/payments/esewa/verify?data=<base64>
router.get(
  '/esewa/verify',
  authenticate,
  asyncHandler(async (req, res) => {
    const { data } = req.query;
    if (!data) throw Err.badRequest('Missing data parameter');

    let decoded;
    try { decoded = JSON.parse(Buffer.from(data, 'base64').toString('utf8')); }
    catch { throw Err.badRequest('Invalid data payload'); }

    const { transaction_uuid, status, signed_field_names, signature: receivedSig } = decoded;

    if (status !== 'COMPLETE') throw Err.badRequest(`eSewa payment not complete (status: ${status})`);

    const fields      = signed_field_names.split(',');
    const msg         = fields.map((f) => `${f}=${decoded[f]}`).join(',');
    const expectedSig = esewaSignature(msg);
    if (expectedSig !== receivedSig) throw Err.badRequest('eSewa signature mismatch — possible tampering');

    const order = await Order.findOne({ 'payment.esewaTransactionUuid': transaction_uuid });
    if (!order) throw Err.notFound('Order not found for this transaction');

    order.payment.status   = 'paid';
    order.payment.esewaRefId = decoded.transaction_code ?? transaction_uuid;
    order.payment.paidAt   = new Date();
    order.status           = 'confirmed';
    order.timeline.push({ status: 'confirmed', note: `eSewa payment verified. Ref: ${order.payment.esewaRefId}` });
    await order.save();

    res.json({ success: true, data: { order: { _id: order._id, orderNumber: order.orderNumber, status: order.status, total: order.pricing.total } } });
  }),
);

// POST /api/payments/esewa/failure (eSewa posts here on failure)
router.post('/esewa/failure', asyncHandler(async (_req, res) => {
  res.json({ success: false, message: 'Payment was cancelled or failed.' });
}));


// ─────────────────────────────────────────────────────────────
// Khalti v2
// ─────────────────────────────────────────────────────────────
const KHALTI_SECRET_KEY   = process.env.KHALTI_SECRET_KEY  || 'live_secret_key_68791341fdd94846a146f0457ff7b455';
const KHALTI_INITIATE_URL = 'https://a.khalti.com/api/v2/epayment/initiate/';
const KHALTI_LOOKUP_URL   = 'https://a.khalti.com/api/v2/epayment/lookup/';

// POST /api/payments/khalti/initiate
router.post(
  '/khalti/initiate',
  authenticate,
  asyncHandler(async (req, res) => {
    const { orderId } = req.body;
    if (!orderId) throw Err.badRequest('orderId is required');

    const order = await Order.findById(orderId);
    if (!order) throw Err.notFound('Order not found');
    if (order.customerId.toString() !== req.user._id.toString()) throw Err.forbidden('Not your order');
    if (order.payment.status === 'paid') throw Err.badRequest('Order already paid');

    // Khalti amount is in paisa (1 Rs = 100 paisa)
    const amountPaisa = Math.round(order.pricing.total * 100);

    const khaltiRes = await fetch(KHALTI_INITIATE_URL, {
      method:  'POST',
      headers: {
        'Authorization': `Key ${KHALTI_SECRET_KEY}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({
        return_url:            `${CLIENT_URL}/payment/khalti`,
        website_url:           CLIENT_URL,
        amount:                amountPaisa,
        purchase_order_id:     order.orderNumber,
        purchase_order_name:   `BBSM Order ${order.orderNumber}`,
        customer_info: {
          name:  order.delivery?.name  || 'Customer',
          email: req.user.email        || '',
          phone: order.delivery?.phone || '',
        },
      }),
    });

    const khaltiData = await khaltiRes.json();

    if (!khaltiRes.ok) {
      throw Err.badRequest(
        khaltiData?.detail || khaltiData?.error_key || 'Khalti initiation failed',
      );
    }

    order.payment.khaltiPidx = khaltiData.pidx;
    await order.save();

    res.json({
      success: true,
      data: { payment_url: khaltiData.payment_url, pidx: khaltiData.pidx },
    });
  }),
);

// GET /api/payments/khalti/verify?pidx=...&status=...&purchase_order_id=...
router.get(
  '/khalti/verify',
  authenticate,
  asyncHandler(async (req, res) => {
    const { pidx, status } = req.query;
    if (!pidx) throw Err.badRequest('Missing pidx');

    if (status && status !== 'Completed') {
      throw Err.badRequest(`Khalti payment not completed (status: ${status})`);
    }

    // Server-side lookup — confirms the actual payment with Khalti
    const lookupRes = await fetch(KHALTI_LOOKUP_URL, {
      method:  'POST',
      headers: {
        'Authorization': `Key ${KHALTI_SECRET_KEY}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({ pidx }),
    });

    const lookup = await lookupRes.json();

    if (!lookupRes.ok || lookup.status !== 'Completed') {
      throw Err.badRequest(lookup?.detail || `Khalti lookup failed (status: ${lookup?.status})`);
    }

    const order = await Order.findOne({ 'payment.khaltiPidx': pidx });
    if (!order) throw Err.notFound('Order not found for this Khalti transaction');

    // Guard against duplicate callbacks
    if (order.payment.status === 'paid') {
      return res.json({ success: true, data: { order: { _id: order._id, orderNumber: order.orderNumber, status: order.status, total: order.pricing.total } } });
    }

    order.payment.status            = 'paid';
    order.payment.khaltiTransactionId = lookup.transaction_id;
    order.payment.paidAt            = new Date();
    order.status                    = 'confirmed';
    order.timeline.push({ status: 'confirmed', note: `Khalti payment verified. Txn: ${lookup.transaction_id}` });
    await order.save();

    res.json({ success: true, data: { order: { _id: order._id, orderNumber: order.orderNumber, status: order.status, total: order.pricing.total } } });
  }),
);


// ─────────────────────────────────────────────────────────────
// FonePay
// ─────────────────────────────────────────────────────────────
const FONEPAY_MERCHANT_CODE = process.env.FONEPAY_MERCHANT_CODE || 'TEST_BBSM';
const FONEPAY_SECRET_KEY    = process.env.FONEPAY_SECRET_KEY    || 'test_fonepay_secret_key_bbsm';
const FONEPAY_URL = process.env.NODE_ENV === 'production'
  ? 'https://fonepay.com/api/merchant/merchantDetailsForThirdParty'
  : 'https://dev.fonepay.com/api/merchant/merchantDetailsForThirdParty';

function fonepaySignature(message) {
  return crypto.createHmac('sha256', FONEPAY_SECRET_KEY).update(message).digest('hex');
}

// POST /api/payments/fonepay/initiate
router.post(
  '/fonepay/initiate',
  authenticate,
  asyncHandler(async (req, res) => {
    const { orderId } = req.body;
    if (!orderId) throw Err.badRequest('orderId is required');

    const order = await Order.findById(orderId);
    if (!order) throw Err.notFound('Order not found');
    if (order.customerId.toString() !== req.user._id.toString()) throw Err.forbidden('Not your order');
    if (order.payment.status === 'paid') throw Err.badRequest('Order already paid');

    // PRN: unique payment reference (max 25 chars)
    const PRN  = `BB${order._id.toString().slice(-10)}${Date.now().toString().slice(-6)}`.slice(0, 25);
    const AMT  = order.pricing.total.toFixed(2);
    const CRN  = 'NPR';
    const now  = new Date();
    const DT   = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}/${now.getFullYear()}`;
    const R1   = `BBSM-${order.orderNumber}`;
    const R2   = 'GroceryPurchase';
    const RU   = `${CLIENT_URL}/payment/fonepay`;
    const MD   = 'P';

    const message = `${FONEPAY_MERCHANT_CODE},${MD},${PRN},${AMT},${CRN},${DT},${R1},${R2},${RU}`;
    const DV      = fonepaySignature(message);

    order.payment.fonepayPRN = PRN;
    await order.save();

    res.json({
      success: true,
      data: {
        paymentUrl: FONEPAY_URL,
        fields: { PID: FONEPAY_MERCHANT_CODE, MD, PRN, AMT, CRN, DT, R1, R2, DV, RU },
      },
    });
  }),
);

// GET /api/payments/fonepay/verify?PRN=...&BID=...&RC=...&DV=...
router.get(
  '/fonepay/verify',
  authenticate,
  asyncHandler(async (req, res) => {
    const { PRN, BID = '', INI = '', P_AMT = '', R_AMT = '0', RC, DV: receivedDV } = req.query;

    if (!PRN) throw Err.badRequest('Missing PRN');
    if (RC !== 'successful') throw Err.badRequest(`FonePay payment failed (RC: ${RC})`);

    // Verify callback signature: HMAC of PID,BID,INI,P_AMT,R_AMT,RC
    const msg         = `${FONEPAY_MERCHANT_CODE},${BID},${INI},${P_AMT},${R_AMT},${RC}`;
    const expectedDV  = fonepaySignature(msg);

    if (receivedDV && expectedDV !== receivedDV) {
      throw Err.badRequest('FonePay signature mismatch — possible tampering');
    }

    const order = await Order.findOne({ 'payment.fonepayPRN': PRN });
    if (!order) throw Err.notFound('Order not found for this FonePay transaction');

    if (order.payment.status === 'paid') {
      return res.json({ success: true, data: { order: { _id: order._id, orderNumber: order.orderNumber, status: order.status, total: order.pricing.total } } });
    }

    order.payment.status         = 'paid';
    order.payment.fonepayBankRef = BID || PRN;
    order.payment.paidAt         = new Date();
    order.status                 = 'confirmed';
    order.timeline.push({ status: 'confirmed', note: `FonePay payment verified. Bank Ref: ${BID}` });
    await order.save();

    res.json({ success: true, data: { order: { _id: order._id, orderNumber: order.orderNumber, status: order.status, total: order.pricing.total } } });
  }),
);

export default router;
