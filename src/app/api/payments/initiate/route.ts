import { NextResponse } from 'next/server';
import { createPaymentSession } from '@/src/lib/paymentAuth';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      orderNumber?: string;
      amount?: number;
      method?: string;
      customerEmail?: string;
    };

    const result = createPaymentSession({
      orderNumber: body.orderNumber,
      amount: body.amount,
      method: body.method,
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Invalid payment initiation request.' }, { status: 400 });
  }
}
