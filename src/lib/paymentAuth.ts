import crypto from 'node:crypto';

export type OnlinePaymentMethod = 'bkash' | 'sslcommerz' | 'card';

export interface PaymentSessionPayload {
  sessionId: string;
  orderNumber: string;
  method: OnlinePaymentMethod;
  amount: number;
  currency: 'BDT' | 'USD';
  gatewayMode: 'live' | 'sandbox';
  issuedAt: number;
  signature: string;
}

export interface PaymentVerificationResult {
  verified: boolean;
  paymentStatus?: 'Paid';
  paymentReference?: string;
  verifiedAt?: string;
  error?: string;
  statusCode?: number;
}

const SESSION_TTL_MS = 15 * 60 * 1000;
const globalForPayment = globalThis as unknown as { __fsPaymentSecret?: string };

function getPaymentSecret(): string {
  const configured = process.env.PAYMENT_HMAC_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!globalForPayment.__fsPaymentSecret) {
    globalForPayment.__fsPaymentSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForPayment.__fsPaymentSecret;
}

function normalizeMethod(raw?: string): OnlinePaymentMethod {
  if (raw === 'bkash' || raw === 'sslcommerz') return raw;
  return 'card';
}

function signPaymentPayload(
  sessionId: string,
  orderNumber: string,
  amount: number,
  method: OnlinePaymentMethod,
  issuedAt: number
): string {
  return crypto
    .createHmac('sha256', getPaymentSecret())
    .update(`${sessionId}:${orderNumber}:${amount.toFixed(2)}:${method}:${issuedAt}`)
    .digest('hex');
}

export function getGatewayHealth() {
  return {
    status: 'ok',
    service: 'flavory-savoria-api',
    runtime: 'nextjs-app-router',
    gateways: {
      bkashConfigured: Boolean(process.env.BKASH_APP_KEY && process.env.BKASH_APP_SECRET),
      sslcommerzConfigured: Boolean(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD),
    },
  };
}

export function createPaymentSession(input: {
  orderNumber?: string;
  amount?: number;
  method?: string;
}): PaymentSessionPayload | { error: string } {
  const orderNumber = typeof input.orderNumber === 'string' ? input.orderNumber.trim() : '';
  const amount = typeof input.amount === 'number' ? input.amount : Number(input.amount);

  if (!/^[A-Za-z0-9-]{4,40}$/.test(orderNumber) || !Number.isFinite(amount) || amount <= 0 || amount > 50000) {
    return { error: 'Valid orderNumber and positive amount are required.' };
  }

  const method = normalizeMethod(input.method);
  const sessionId = `PAY-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  const issuedAt = Date.now();
  const signature = signPaymentPayload(sessionId, orderNumber, amount, method, issuedAt);

  const isLive =
    (method === 'bkash' && Boolean(process.env.BKASH_APP_KEY && process.env.BKASH_APP_SECRET)) ||
    (method === 'sslcommerz' && Boolean(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD));

  return {
    sessionId,
    orderNumber,
    method,
    amount: Number(amount.toFixed(2)),
    currency: method === 'bkash' || method === 'sslcommerz' ? 'BDT' : 'USD',
    gatewayMode: isLive ? 'live' : 'sandbox',
    issuedAt,
    signature,
  };
}

export function verifyPaymentSession(input: {
  sessionId?: string;
  orderNumber?: string;
  amount?: number;
  method?: string;
  issuedAt?: number;
  transactionRef?: string;
  signature?: string;
}): PaymentVerificationResult {
  const sessionId = typeof input.sessionId === 'string' ? input.sessionId.trim() : '';
  const orderNumber = typeof input.orderNumber === 'string' ? input.orderNumber.trim() : '';
  const amount = typeof input.amount === 'number' ? input.amount : Number(input.amount);
  const issuedAt = typeof input.issuedAt === 'number' ? input.issuedAt : Number(input.issuedAt);
  const signature = typeof input.signature === 'string' ? input.signature.trim() : '';
  const cleanTrx = typeof input.transactionRef === 'string' ? input.transactionRef.trim() : '';

  if (
    !sessionId ||
    !/^[A-Za-z0-9-]{4,40}$/.test(orderNumber) ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !Number.isFinite(issuedAt) ||
    !signature
  ) {
    return {
      verified: false,
      error: 'Missing required payment verification fields.',
      statusCode: 400,
    };
  }

  const now = Date.now();
  if (issuedAt > now + 30_000 || now - issuedAt > SESSION_TTL_MS) {
    return {
      verified: false,
      error: 'Payment session expired. Please submit your order again.',
      statusCode: 404,
    };
  }

  if (cleanTrx.length < 4 || cleanTrx.length > 64 || !/^[A-Za-z0-9._-]+$/.test(cleanTrx)) {
    return {
      verified: false,
      error: 'Invalid transaction reference.',
      statusCode: 400,
    };
  }

  const method = normalizeMethod(input.method);
  const expectedSig = signPaymentPayload(sessionId, orderNumber, amount, method, issuedAt);

  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  const providedBuf = Buffer.from(signature, 'utf8');
  const sigMatches = expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!sigMatches) {
    return {
      verified: false,
      error: 'Payment signature or amount mismatch.',
      statusCode: 403,
    };
  }

  return {
    verified: true,
    paymentStatus: 'Paid',
    paymentReference: `${method.toUpperCase()}-${cleanTrx}-${sessionId.slice(-4)}`,
    verifiedAt: new Date().toISOString(),
  };
}
