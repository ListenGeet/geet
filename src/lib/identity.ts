import { db } from './supabase-admin';
import { adminEmails } from './env';
import { logger } from './logger';

export type Provider = 'clerk' | 'firebase';

function baseUsername(s: string) {
  const b = (s || 'listener')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20);
  return b || 'listener';
}

async function usernameFor(uid: string, email: string | null) {
  const base = baseUsername(email ? email.split('@')[0] : uid.replace(/[^a-z0-9_]/gi, '').slice(0, 20));
  let candidate = base;
  for (let i = 0; i < 8; i++) {
    const { data } = await db().from('profiles').select('id').eq('username', candidate).maybeSingle();
    if (!data) return candidate;
    candidate = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
  }
  return `${base}_${Date.now().toString(36)}`;
}

/**
 * Resolve (provider, providerUid) to ONE canonical Geet profile id.
 * Linking happens only when email is verified. Firebase reuses an existing
 * (verified) profile id when the email matches. Clerk creates/claims its own id
 * and migrates an earlier profile (e.g. Firebase-created) onto it.
 */
export async function resolveUser(
  provider: Provider,
  providerUid: string,
  email: string | null,
  emailVerified: boolean,
  extras?: { displayName?: string | null; avatarUrl?: string | null },
): Promise<string> {
  // 1. existing identity?
  const { data: existingId } = await db()
    .from('identities')
    .select('profile_id')
    .eq('provider', provider)
    .eq('provider_uid', providerUid)
    .maybeSingle();
  if (existingId?.profile_id) {
    // keep profile email/verified fresh
    await db()
      .from('profiles')
      .update({ email: email ?? undefined, email_verified: emailVerified })
      .eq('id', existingId.profile_id);
    return existingId.profile_id;
  }

  const isVerified = emailVerified === true && !!email;
  const normalizedEmail = (email || '').toLowerCase().trim() || null;

  // 2. verified email pointing at another provider? link.
  let linkedProfileId: string | null = null;
  if (isVerified && normalizedEmail) {
    const { data: candidates } = await db()
      .from('identities')
      .select('profile_id, created_at')
      .eq('email_verified', true)
      .ilike('email', normalizedEmail);
    // pick oldest identity (first created account)
    if (candidates?.length) {
      candidates.sort(
        (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );
      linkedProfileId = candidates[0].profile_id;
    } else {
      // fall back to profiles with verified email
      const { data: prof } = await db()
        .from('profiles')
        .select('id, created_at')
        .eq('email', normalizedEmail)
        .eq('email_verified', true);
      if (prof?.length) {
        prof.sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        linkedProfileId = prof[0].id;
      }
    }
  }

  // Firebase: reuse the existing profile id (usually a Clerk id) when linked.
  if (provider === 'firebase' && linkedProfileId) {
    await db().from('identities').insert({
      provider,
      provider_uid: providerUid,
      email: normalizedEmail,
      email_verified: emailVerified,
      profile_id: linkedProfileId,
    });
    if (isVerified)
      await db()
        .from('profiles')
        .update({ email: normalizedEmail, email_verified: true })
        .eq('id', linkedProfileId);
    return linkedProfileId;
  }

  // Clerk (and unlinked): canonical id is the clerk uid. If an earlier profile exists
  // for this email (e.g. Firebase-created), migrate it onto the new clerk id.
  const newId = providerUid;
  if (provider === 'clerk' && linkedProfileId && linkedProfileId !== newId) {
    // transfer ownership then remove old profile
    try {
      await db().rpc('transfer_profile', { old_id: linkedProfileId, new_id: newId });
    } catch (e) {
      logger.error('identity transfer failed', e);
    }
    try {
      await db()
        .from('profiles')
        .update({ email: normalizedEmail, email_verified: emailVerified })
        .eq('id', newId);
    } catch {}
  }

  // ensure profile row exists
  const { data: profile } = await db().from('profiles').select('id').eq('id', newId).maybeSingle();
  if (!profile) {
    const wantAdmin = !!normalizedEmail && adminEmails().includes(normalizedEmail);
    const uname = await usernameFor(newId, normalizedEmail);
    await db()
      .from('profiles')
      .insert({
        id: newId,
        username: uname,
        display_name: extras?.displayName || (normalizedEmail ? normalizedEmail.split('@')[0] : 'listener'),
        avatar_url: extras?.avatarUrl ?? null,
        role: wantAdmin ? 'admin' : 'user',
        email: normalizedEmail,
        email_verified: emailVerified,
      });
  } else {
    const u = extras?.avatarUrl;
    if (u)
      await db()
        .from('profiles')
        .update({ avatar_url: u, email: normalizedEmail ?? undefined, email_verified: emailVerified })
        .eq('id', newId);
    else
      await db()
        .from('profiles')
        .update({ email: normalizedEmail ?? undefined, email_verified: emailVerified })
        .eq('id', newId);
  }

  await db().from('identities').insert({
    provider,
    provider_uid: providerUid,
    email: normalizedEmail,
    email_verified: emailVerified,
    profile_id: newId,
  });

  return newId;
}
