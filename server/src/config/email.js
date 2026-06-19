import nodemailer from 'nodemailer';
import { env } from './env.js';
import { logger } from './logger.js';

let _transporter = null;

export function getTransporter() {
  if (_transporter) return _transporter;

  if (env.NODE_ENV === 'production') {
    // Real SMTP — set SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS in .env
    _transporter = nodemailer.createTransport({
      host:   env.SMTP_HOST,
      port:   Number(env.SMTP_PORT ?? 587),
      secure: Number(env.SMTP_PORT) === 465,
      auth:   { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  } else {
    // Dev / test — use Ethereal (auto-created fake account; logs preview URL)
    nodemailer.createTestAccount().then((account) => {
      _transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        auth: { user: account.user, pass: account.pass },
      });
      logger.info({ user: account.user }, 'Ethereal email account ready');
    });

    // Placeholder so callers don't crash before Ethereal is ready
    _transporter = nodemailer.createTransport({ jsonTransport: true });
  }

  return _transporter;
}

/**
 * Send an email.  Returns null silently if anything goes wrong —
 * email should never crash the main request/response flow.
 */
export async function sendMail({ to, subject, html, text }) {
  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: `"BBSM Supermarket" <${env.EMAIL_FROM ?? 'noreply@bbsm.com.np'}>`,
      to,
      subject,
      html,
      text,
    });

    // In dev Ethereal prints a URL you can open in the browser
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      logger.info({ previewUrl, to, subject }, 'Email sent (Ethereal preview)');
    } else {
      logger.info({ to, subject }, 'Email sent');
    }
    return info;
  } catch (err) {
    logger.error({ err, to, subject }, 'Failed to send email');
    return null;
  }
}
