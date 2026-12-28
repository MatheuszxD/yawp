import { NextResponse } from 'next/server';
import { currentUserId } from '@/lib/server/auth';
import { getState } from '@/lib/server/core';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(await getState(await currentUserId()), { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('state failed', e);
    return NextResponse.json({ error: 'The server could not load Yawp right now. Try again in a moment.' }, { status: 500 });
  }
}
