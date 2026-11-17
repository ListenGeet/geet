import { NextRequest, NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { getCurrentGeetUserId } from './auth';
import { db } from './supabase-admin';
import { adminEmails } from './env';
import { logger, setLogContext, withLogContext } from './logger';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public headers?: Record<string, string>,
  ) {
    super(message);
  }
}

type Ctx<P> = { params: Promise<P> };
export function handle<P = Record<string, string>>(fn: (req: NextRequest, ctx: Ctx<P>) => Promise<Response>) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    const requestId = req.headers.get('x-vercel-id') ?? crypto.randomUUID();
    return withLogContext({ route: req.nextUrl.pathname, requestId }, async () => {
      try {
        return await fn(req, ctx);
      } catch (e: unknown) {
        if (e instanceof HttpError)
          return NextResponse.json({ error: e.message }, { status: e.status, headers: e.headers });
        logger.error('unhandled api error', e);
        return NextResponse.json(
          { error: 'Something went wrong on our side. Try again in a moment.' },
          { status: 500 },
        );
      }
    });
  };
}

export async function requireUser(): Promise<string> {
  const id = await getCurrentGeetUserId();
  if (!id) throw new HttpError(401, 'Sign in to do that.');
  setLogContext({ uid: id });
  return id;
}

export async function requireAdmin(): Promise<string> {
  const id = await requireUser();
  const { data } = await db().from('profiles').select('role').eq('id', id).single();
  if (data?.role !== 'admin') throw new HttpError(403, 'Admins only.');
  return id;
}

/**
 * Create the profile row for the signed-in Clerk user if it is missing. Calling Clerk is a network round trip,
 * so an existing profile is returned as-is unless `sync` is set (only /api/me and upload do that, to promote
 * admins and refresh the avatar).
 */
export async function ensureProfile(userId: string, opts: { sync?: boolean } = {}) {
  const { data: existing } = await db().from('profiles').select('*').eq('id', userId).maybeSingle();
  if (existing && !opts.sync) return existing;
  const u = await currentUser();
  const email = u?.primaryEmailAddress?.emailAddress?.toLowerCase() ?? '';
  const wantAdmin = !!email && adminEmails().includes(email);
  if (existing) {
    if (wantAdmin && existing.role !== 'admin') {
      await db().from('profiles').update({ role: 'admin' }).eq('id', userId);
      existing.role = 'admin';
    }
    // Profile picture comes from Clerk: keep it fresh when the person changes it there.
    if (u?.imageUrl && u.imageUrl !== existing.avatar_url) {
      await db().from('profiles').update({ avatar_url: u.imageUrl }).eq('id', userId);
      existing.avatar_url = u.imageUrl;
    }
    return existing;
  }
  const base =
    (u?.username || email.split('@')[0] || 'listener')
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 20) || 'listener';
  const display = [u?.firstName, u?.lastName].filter(Boolean).join(' ') || u?.username || base;
  for (let i = 0; i < 5; i++) {
    const username = i === 0 ? base : `${base}${Math.floor(1000 + Math.random() * 9000)}`;
    const { data, error } = await db()
      .from('profiles')
      .insert({
        id: userId,
        username,
        display_name: display,
        avatar_url: u?.imageUrl ?? null,
        role: wantAdmin ? 'admin' : 'user',
      })
      .select('*')
      .single();
    if (!error) return data;
    if (!/duplicate|unique/i.test(error.message)) throw new Error(error.message);
  }
  throw new Error('Could not create a unique username');
}

export async function bump(
  userId: string,
  field: 'full_plays' | 'uploads' | 'ai_requests',
  max: number,
): Promise<boolean> {
  const { data, error } = await db().rpc('bump_usage', { p_user: userId, p_field: field, p_max: max });
  if (error) throw new Error(error.message);
  return data !== -1;
}
