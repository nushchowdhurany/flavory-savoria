import { NextResponse } from 'next/server';
import { getGatewayHealth } from '@/src/lib/paymentAuth';

export async function GET() {
  return NextResponse.json(getGatewayHealth());
}
