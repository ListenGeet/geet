import { createRemoteJWKSet, jwtVerify } from 'jose';

const projectId = () => process.env.FIREBASE_PROJECT_ID;

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
function keys() {
  if (!jwks)
    jwks = createRemoteJWKSet(
      new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
    );
  return jwks;
}

export type FirebaseClaims = {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

export async function verifyFirebaseIdToken(token: string): Promise<FirebaseClaims | null> {
  const pid = projectId();
  if (!pid) throw new Error('FIREBASE_PROJECT_ID not configured');
  try {
    const { payload } = await jwtVerify(token, keys(), {
      issuer: `https://securetoken.google.com/${pid}`,
      audience: pid,
    });
    if (!payload.sub || typeof payload.sub !== 'string') return null;
    return payload as FirebaseClaims;
  } catch {
    return null;
  }
}
