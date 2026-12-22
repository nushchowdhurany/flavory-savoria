import { NextResponse } from 'next/server';
import { verifyPaymentSession } from '@/src/lib/paymentAuth';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      sessionId?: string;
      orderNumber?: string;
      amount?: number;
      method?: string;
      issuedAt?: number;
      transactionRef?: string;
      signature?: string;
    };

    const result = verifyPaymentSession(body);
    if (!result.verified) {
      return NextResponse.json(
        { verified: false, error: result.error || 'Verification failed.' },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      verified: true,
      paymentStatus: result.paymentStatus,
      paymentReference: result.paymentReference,
      verifiedAt: result.verifiedAt,
    });
  } catch {
    return NextResponse.json({ verified: false, error: 'Invalid verification payload.' }, { status: 400 });
  }
}
