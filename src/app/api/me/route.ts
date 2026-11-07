import { NextResponse } from 'next/server';
import { handle, requireUser, ensureProfile } from '@/lib/api';

export const POST = handle(async () => {
  const id = await requireUser();
  return NextResponse.json(await ensureProfile(id, { sync: true }));
});
