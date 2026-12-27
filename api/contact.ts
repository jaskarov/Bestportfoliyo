import type { VercelRequest, VercelResponse } from '@vercel/node';

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 5;
const FETCH_TIMEOUT_MS = 8000;

const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_MESSAGE_LENGTH = 3000;
const MAX_DATE_LENGTH = 40;
const MAX_TIME_LENGTH = 10;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LOCALHOST_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

// In-memory sliding-window store per serverless isolate (best-effort throttle).
const ipHits = new Map<string, number[]>();

const firstHeaderValue = (value: string | string[] | undefined): string => {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
};

const normalizeOrigin = (value: string): string | null => {
  try {
    return new URL(value).origin.toLowerCase();
  } catch {
    return null;
  }
};

const isAllowedOrigin = (req: VercelRequest): boolean => {
  const originHeader = firstHeaderValue(req.headers.origin).trim();
  if (!originHeader) {
    // Allow requests without an Origin header (e.g., same-origin non-CORS or server checks).
    return true;
  }

  const normalizedOrigin = normalizeOrigin(originHeader);
  if (!normalizedOrigin) return false;

  if (LOCALHOST_ORIGIN_REGEX.test(normalizedOrigin)) {
    return true;
  }

  const host = firstHeaderValue(req.headers['x-forwarded-host'] || req.headers.host)
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (host) {
    const proto = firstHeaderValue(req.headers['x-forwarded-proto']).split(',')[0].trim().toLowerCase();
    const expectedHttps = normalizeOrigin(`https://${host}`);
    const expectedProto = proto ? normalizeOrigin(`${proto}://${host}`) : null;
    if (normalizedOrigin === expectedHttps || (expectedProto && normalizedOrigin === expectedProto)) {
      return true;
    }
  }

  const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((entry) => normalizeOrigin(entry.trim()))
    .filter((entry): entry is string => Boolean(entry));

  return configuredOrigins.includes(normalizedOrigin);
};

const getClientIp = (req: VercelRequest): string => {
  const forwarded = firstHeaderValue(req.headers['x-forwarded-for']).split(',')[0].trim();
  if (forwarded) return forwarded;
  const realIp = firstHeaderValue(req.headers['x-real-ip']).trim();
  if (realIp) return realIp;
  return req.socket?.remoteAddress || 'unknown';
};

const checkRateLimit = (ip: string, now: number): { allowed: boolean; retryAfterSec: number } => {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;

  // Opportunistically prune stale entries to keep memory bounded.
  if (ipHits.size > 200) {
    for (const [key, timestamps] of ipHits.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        ipHits.delete(key);
      } else {
        ipHits.set(key, fresh);
      }
    }
  }

  const recent = (ipHits.get(ip) || []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    ipHits.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  ipHits.set(ip, recent);
  return { allowed: true, retryAfterSec: 0 };
};

const sanitizeSingleLine = (value: string): string =>
  value.replace(/[\r\n\t\x00-\x1F\x7F]+/g, ' ').trim();

const sanitizeMultiline = (value: string): string =>
  value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/g, '').trim();

const parseJsonBody = (raw: unknown): Record<string, unknown> | null => {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
};

const getValidatedPayload = (
  body: Record<string, unknown>
):
  | {
      ok: true;
      data: {
        name: string;
        email: string;
        message: string;
        source: 'contact' | 'booking';
        bookingDate: string;
        bookingTime: string;
      };
    }
  | { ok: false; error: string } => {
  if (typeof body.name !== 'string' || typeof body.email !== 'string') {
    return { ok: false, error: 'Name and email must be strings.' };
  }

  const name = sanitizeSingleLine(body.name);
  const email = sanitizeSingleLine(body.email).toLowerCase();

  if (name.length < 1 || name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Name must be between 1 and ${MAX_NAME_LENGTH} characters.` };
  }

  if (email.length < 3 || email.length > MAX_EMAIL_LENGTH || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Please provide a valid email address.' };
  }

  const rawSource = body.source ?? 'contact';
  if (rawSource !== 'contact' && rawSource !== 'booking') {
    return { ok: false, error: 'Invalid lead source.' };
  }

  if (body.message !== undefined && typeof body.message !== 'string') {
    return { ok: false, error: 'Message must be a string.' };
  }
  const message = body.message ? sanitizeMultiline(body.message) : '';
  if (message.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, error: `Message must not exceed ${MAX_MESSAGE_LENGTH} characters.` };
  }

  if (body.bookingDate !== undefined && typeof body.bookingDate !== 'string') {
    return { ok: false, error: 'Booking date must be a string.' };
  }
  const bookingDate = body.bookingDate ? sanitizeSingleLine(body.bookingDate) : '';
  if (bookingDate.length > MAX_DATE_LENGTH) {
    return { ok: false, error: 'Booking date is too long.' };
  }

  if (body.bookingTime !== undefined && typeof body.bookingTime !== 'string') {
    return { ok: false, error: 'Booking time must be a string.' };
  }
  const bookingTime = body.bookingTime ? sanitizeSingleLine(body.bookingTime) : '';
  if (bookingTime.length > MAX_TIME_LENGTH) {
    return { ok: false, error: 'Booking time is too long.' };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      message,
      source: rawSource,
      bookingDate,
      bookingTime,
    },
  };
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ success: false, error: 'Forbidden origin.' });
  }

  const now = Date.now();
  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(ip, now);
  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.retryAfterSec));
    return res.status(429).json({
      success: false,
      error: 'Too many requests. Please wait before submitting again.',
    });
  }

  try {
    const body = parseJsonBody(req.body);
    if (!body) {
      return res.status(400).json({ success: false, error: 'Invalid JSON payload.' });
    }

    const validated = getValidatedPayload(body);
    if (!validated.ok) {
      return res.status(400).json({ success: false, error: validated.error });
    }

    const { name, email, message, source, bookingDate, bookingTime } = validated.data;

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    const webhookUrl = process.env.CRM_WEBHOOK_URL || process.env.GOOGLE_SHEET_WEBHOOK_URL;

    const hasTelegramConfig = Boolean(botToken && chatId);
    const hasWebhookConfig = Boolean(webhookUrl);

    if (!hasTelegramConfig && !hasWebhookConfig) {
      return res.status(503).json({
        success: false,
        telegramSent: false,
        error: 'Notification service is not configured.',
      });
    }

    const timestamp = new Date(now).toISOString();
    const title = source === 'booking' ? 'Yangi Uchrashuv Sorovi (Booking)' : 'Yangi Portfolio Xabari';
    const lines = [title, `Ism: ${name}`, `Email: ${email}`];

    if (message) lines.push(`Xabar: ${message}`);
    if (bookingDate) lines.push(`Sana: ${bookingDate}`);
    if (bookingTime) lines.push(`Vaqt: ${bookingTime}`);
    lines.push('Manba: bestportfoliyo.vercel.app');
    lines.push(`Vaqt: ${timestamp}`);

    const text = lines.join('\n');

    let telegramSent = false;
    let webhookSent = false;

    if (hasTelegramConfig) {
      try {
        const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            disable_web_page_preview: true,
          }),
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });
        telegramSent = tgRes.ok;
      } catch {
        telegramSent = false;
      }
    }

    if (hasWebhookConfig && webhookUrl) {
      try {
        const hookRes = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            email,
            message,
            source,
            bookingDate,
            bookingTime,
            timestamp,
          }),
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });
        webhookSent = hookRes.ok;
      } catch {
        webhookSent = false;
      }
    }

    if (hasTelegramConfig && !telegramSent) {
      return res.status(502).json({
        success: false,
        telegramSent: false,
        webhookSent,
        error: 'Failed to deliver notification.',
      });
    }

    if (!telegramSent && !webhookSent) {
      return res.status(502).json({
        success: false,
        telegramSent: false,
        webhookSent: false,
        error: 'Failed to deliver notification.',
      });
    }

    return res.status(200).json({
      success: true,
      telegramSent,
      webhookSent,
      message: 'Lead captured securely on server.',
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
    });
  }
}
