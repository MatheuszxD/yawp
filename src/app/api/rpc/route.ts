import { NextResponse } from 'next/server';
import { Fail, runAction } from '@/lib/server/actions';
import { currentUserId, sameOrigin } from '@/lib/server/auth';
import { bustShared } from '@/lib/server/core';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!sameOrigin()) return NextResponse.json({ error: 'Request blocked.' }, { status: 403 });
  const me = await currentUserId();
  if (!me) return NextResponse.json({ error: 'Log in to do that.' }, { status: 401 });
  try {
    const { action, ...payload } = await req.json();
    const result = await runAction(me, String(action), payload);
    bustShared();
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof Fail) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error('rpc failed', e);
    return NextResponse.json({ error: 'Something went wrong on our side. Try again.' }, { status: 500 });
  }
}
