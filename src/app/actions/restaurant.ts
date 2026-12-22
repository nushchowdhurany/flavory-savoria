'use server';

import { createPaymentSession, verifyPaymentSession } from '@/src/lib/paymentAuth';

export interface ServerValidationResult<T = Record<string, string>> {
  ok: boolean;
  error?: string;
  data?: T;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function validateCheckoutOrderAction(input: {
  fullName: string;
  email: string;
  phone: string;
  orderType: 'delivery' | 'pickup';
  street: string;
  city: string;
  instructions?: string;
  items: { quantity: number; unitPrice: number }[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
}): Promise<ServerValidationResult<{ orderNumber: string; sanitizedTotal: number; estimatedPrepMinutes: number }>> {
  const fullName = input.fullName.trim().slice(0, 120);
  const email = input.email.trim().slice(0, 180);
  const phone = input.phone.trim().slice(0, 32);
  const street = input.street.trim().slice(0, 200);
  const city = input.city.trim().slice(0, 80);

  if (!fullName || !EMAIL_RE.test(email) || phone.length < 5) {
    return { ok: false, error: 'Please provide a valid full name, email address, and phone number.' };
  }

  if (input.orderType === 'delivery' && (!street || !city)) {
    return { ok: false, error: 'Please provide a valid delivery street address and city.' };
  }

  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > 40) {
    return { ok: false, error: 'Your order must contain between 1 and 40 line items.' };
  }

  const computedSubtotal = Number(
    input.items
      .reduce((sum, item) => {
        const qty = Math.max(1, Math.min(50, Math.round(Number(item.quantity) || 1)));
        const price = Math.max(0, Number(item.unitPrice) || 0);
        return sum + qty * price;
      }, 0)
      .toFixed(2)
  );

  if (Math.abs(computedSubtotal - Number(input.subtotal)) > 0.05) {
    return { ok: false, error: 'Order subtotal mismatch detected. Please refresh your cart.' };
  }

  const effectiveDeliveryFee = input.orderType === 'pickup' ? 0 : Math.max(0, Number(input.deliveryFee) || 0);
  const discount = Math.max(0, Math.min(computedSubtotal, Number(input.discount) || 0));
  const sanitizedTotal = Math.max(0, Number((computedSubtotal + effectiveDeliveryFee - discount).toFixed(2)));
  const orderNumber = `FS-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  const estimatedPrepMinutes = Math.min(60, 18 + input.items.length * 4);

  return {
    ok: true,
    data: {
      orderNumber,
      sanitizedTotal,
      estimatedPrepMinutes,
    },
  };
}

export async function authorizeOnlinePaymentAction(input: {
  orderNumber: string;
  amount: number;
  method: 'bkash' | 'sslcommerz' | 'card';
  transactionRef: string;
}): Promise<ServerValidationResult<{ paymentReference: string }>> {
  const session = createPaymentSession({
    orderNumber: input.orderNumber,
    amount: input.amount,
    method: input.method,
  });

  if ('error' in session) {
    return { ok: false, error: session.error };
  }

  const verification = verifyPaymentSession({
    sessionId: session.sessionId,
    orderNumber: session.orderNumber,
    amount: session.amount,
    method: session.method,
    issuedAt: session.issuedAt,
    transactionRef: input.transactionRef,
    signature: session.signature,
  });

  if (!verification.verified || !verification.paymentReference) {
    return { ok: false, error: verification.error || 'Online payment authorization failed.' };
  }

  return {
    ok: true,
    data: { paymentReference: verification.paymentReference },
  };
}

export async function validateReservationRequestAction(input: {
  date: string;
  timeSlot: string;
  guestCount: number;
  customerName: string;
  phone: string;
  email: string;
  specialRequests?: string;
}): Promise<ServerValidationResult<{ guestCount: number }>> {
  const todayStr = new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || input.date < todayStr) {
    return { ok: false, error: 'Please select today or a future date.' };
  }
  const guestCount = Math.max(1, Math.min(24, Math.round(Number(input.guestCount) || 2)));
  if (!input.customerName.trim() || input.phone.trim().length < 5 || !EMAIL_RE.test(input.email.trim())) {
    return { ok: false, error: 'Please enter your name, phone number, and valid email.' };
  }
  if (!input.timeSlot.trim()) {
    return { ok: false, error: 'Please select an available dining time slot.' };
  }
  return { ok: true, data: { guestCount } };
}

export async function validateContactInquiryAction(input: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<ServerValidationResult<{ name: string; email: string; phone: string; subject: string; message: string }>> {
  const name = input.name.trim().slice(0, 120);
  const email = input.email.trim().slice(0, 180);
  const phone = (input.phone || '').trim().slice(0, 32);
  const subject = input.subject.trim().slice(0, 160);
  const message = input.message.trim().slice(0, 1500);

  if (!name || !EMAIL_RE.test(email) || !subject || message.length < 5) {
    return { ok: false, error: 'Please complete all required inquiry fields.' };
  }

  return { ok: true, data: { name, email, phone, subject, message } };
}

export async function validateNewsletterAction(email: string): Promise<ServerValidationResult<{ email: string }>> {
  const trimmed = email.trim().toLowerCase().slice(0, 180);
  if (!EMAIL_RE.test(trimmed)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  return { ok: true, data: { email: trimmed } };
}
