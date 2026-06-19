/**
 * Phase 3 concurrency stress test
 *
 * Proves: 50 simultaneous reserve(qty=1) requests against onHand=10
 * Result: exactly 10 succeed, exactly 40 fail with OUT_OF_STOCK.
 * Zero oversells. Zero under-sells (all 10 units claimed).
 *
 * Run: node src/scripts/stressTestReserve.js
 */
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
const __dir = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dir, '../../.env') });

import mongoose from 'mongoose';
import { Inventory } from '../models/Inventory.js';
import { Reservation } from '../models/Reservation.js';
import { StockMovement } from '../models/StockMovement.js';
import { Store } from '../models/Store.js';
import { Product } from '../models/Product.js';

const CONCURRENT_REQUESTS = 50;
const STOCK_LEVEL         = 10;
const RESERVE_QTY         = 1;

async function atomicReserve({ storeId, productId, quantity, cartId }) {
  const inv = await Inventory.findOneAndUpdate(
    {
      productId,
      storeId,
      $expr: { $gte: [{ $subtract: ['$onHand', '$reserved'] }, quantity] },
    },
    { $inc: { reserved: quantity } },
    { new: true },
  );

  if (!inv) {
    const err = new Error('OUT_OF_STOCK');
    err.code  = 'OUT_OF_STOCK';
    throw err;
  }

  await Reservation.create({
    cartId, productId, storeId, quantity,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    status: 'pending',
  });

  return inv;
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB\n');

  // ── Setup: grab any active store + product ────────────────────────
  const store   = await Store.findOne({ status: 'active' });
  const product = await Product.findOne({ isActive: true });
  if (!store || !product) {
    console.error('❌ No active store or product found. Run the seed first.');
    process.exit(1);
  }

  const storeId   = store._id;
  const productId = product._id;

  // ── Reset inventory to exactly STOCK_LEVEL, 0 reserved ───────────
  await Inventory.findOneAndUpdate(
    { productId, storeId },
    { onHand: STOCK_LEVEL, reserved: 0 },
    { upsert: true },
  );
  await Reservation.deleteMany({ productId, storeId });

  console.log(`📦 Stock reset to ${STOCK_LEVEL} units`);
  console.log(`🔫 Firing ${CONCURRENT_REQUESTS} concurrent reserve(qty=${RESERVE_QTY}) requests...\n`);

  // ── Fire all requests simultaneously ─────────────────────────────
  const start = Date.now();
  const results = await Promise.allSettled(
    Array.from({ length: CONCURRENT_REQUESTS }, (_, i) =>
      atomicReserve({
        storeId,
        productId,
        quantity: RESERVE_QTY,
        cartId: `stress-test-cart-${i}`,
      }),
    ),
  );
  const elapsed = Date.now() - start;

  // ── Tally results ─────────────────────────────────────────────────
  const succeeded = results.filter((r) => r.status === 'fulfilled');
  const failed    = results.filter((r) => r.status === 'rejected');
  const outOfStock = failed.filter((r) => r.reason?.code === 'OUT_OF_STOCK');
  const otherErrors = failed.filter((r) => r.reason?.code !== 'OUT_OF_STOCK');

  // ── Verify final DB state ─────────────────────────────────────────
  const finalInv = await Inventory.findOne({ productId, storeId }).lean();
  const reservationCount = await Reservation.countDocuments({ productId, storeId, status: 'pending' });

  const expectedSuccess = Math.floor(STOCK_LEVEL / RESERVE_QTY);
  const passed =
    succeeded.length === expectedSuccess &&
    finalInv.reserved === expectedSuccess &&
    reservationCount === expectedSuccess &&
    otherErrors.length === 0;

  console.log('─'.repeat(52));
  console.log(`  Concurrent requests   : ${CONCURRENT_REQUESTS}`);
  console.log(`  Initial stock         : ${STOCK_LEVEL}`);
  console.log(`  Reserve qty each      : ${RESERVE_QTY}`);
  console.log('─'.repeat(52));
  console.log(`  ✅ Succeeded          : ${succeeded.length}  (expected ${expectedSuccess})`);
  console.log(`  ❌ OUT_OF_STOCK       : ${outOfStock.length}  (expected ${CONCURRENT_REQUESTS - expectedSuccess})`);
  console.log(`  ⚠️  Other errors       : ${otherErrors.length}  (expected 0)`);
  console.log('─'.repeat(52));
  console.log(`  DB reserved after     : ${finalInv.reserved}  (expected ${expectedSuccess})`);
  console.log(`  DB onHand after       : ${finalInv.onHand}    (unchanged, reservation ≠ deduction)`);
  console.log(`  Reservations in DB    : ${reservationCount}  (expected ${expectedSuccess})`);
  console.log(`  Time elapsed          : ${elapsed} ms`);
  console.log('─'.repeat(52));

  if (passed) {
    console.log('\n🎉 PASS — Atomic guarantee holds. Zero oversells.\n');
  } else {
    console.log('\n💥 FAIL — Concurrency guarantee violated!\n');
    if (otherErrors.length > 0) {
      console.log('Unexpected errors:');
      otherErrors.forEach((e) => console.log(' ', e.reason?.message));
    }
    process.exit(1);
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('❌ Stress test crashed:', err.message);
  process.exit(1);
});
