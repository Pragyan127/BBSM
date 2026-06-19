/**
 * Reservation expiry job — runs every 5 minutes.
 *
 * Finds reservations whose expiresAt has passed (status = 'pending'),
 * releases the held inventory, marks them 'expired', and emits live
 * stock-update events so the storefront reflects the freed stock instantly.
 */
import cron from 'node-cron';
import { Reservation } from '../models/Reservation.js';
import { Inventory }   from '../models/Inventory.js';
import { logger }      from '../config/logger.js';
import { emitStockUpdate } from '../config/socket.js';

async function runExpiry() {
  const now = new Date();

  // Find all expired-but-still-pending reservations
  const expired = await Reservation.find({
    status:    'pending',
    expiresAt: { $lte: now },
  }).lean();

  if (expired.length === 0) return;

  logger.info({ count: expired.length }, 'Expiring stale reservations');

  for (const rsv of expired) {
    try {
      // Release held stock atomically
      const inv = await Inventory.findOneAndUpdate(
        {
          productId: rsv.productId,
          storeId:   rsv.storeId,
          reserved:  { $gte: rsv.quantity },
        },
        { $inc: { reserved: -rsv.quantity } },
        { new: true },
      );

      // Mark the reservation expired
      await Reservation.updateOne({ _id: rsv._id }, { $set: { status: 'expired' } });

      if (inv) {
        emitStockUpdate(rsv.storeId.toString(), rsv.productId.toString(), {
          onHand:    inv.onHand,
          reserved:  inv.reserved,
          available: Math.max(0, inv.onHand - inv.reserved),
        });
      }

      logger.debug({ reservationId: rsv._id, productId: rsv.productId }, 'Reservation expired & stock released');
    } catch (err) {
      logger.error({ err, reservationId: rsv._id }, 'Failed to expire reservation');
    }
  }
}

/**
 * Start the cron job.  Called once from server.js after DB connects.
 * Schedule: every 5 minutes  (cron: "star/5 * * * *")
 */
export function startExpiryJob() {
  // Run once immediately on startup to clear any backlog
  runExpiry().catch((e) => logger.error({ e }, 'Initial expiry run failed'));

  cron.schedule('*/5 * * * *', () => {
    runExpiry().catch((e) => logger.error({ e }, 'Expiry cron failed'));
  });

  logger.info('Reservation expiry job scheduled (every 5 min)');
}
