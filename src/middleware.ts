import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse, type NextRequest } from 'next/server';

// Guests may browse home and search; the library, playlist details, and social features need an account.
const isProtected = createRouteMatcher([
  '/library(.*)',
  '/playlists(.*)',
  '/friends(.*)',
  '/chat(.*)',
  '/inbox(.*)',
  '/jam(.*)',
  '/assistant(.*)',
  '/admin(.*)',
  '/onboarding(.*)',
  '/p/(.*)',
  '/dev(.*)',
]);

const withClerk = clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();
});

// Keep public pages diagnosable if a deployment is missing its Clerk key. Production env validation
// still fails the build; this fallback prevents an opaque MIDDLEWARE_INVOCATION_FAILED response.
export default process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
  ? withClerk
  : (req: NextRequest) =>
      isProtected(req)
        ? NextResponse.json({ error: 'Authentication is not configured' }, { status: 503 })
        : NextResponse.next();

// /api/cover is public and never reads the session, so it skips Clerk (faster, and the CDN can cache it cleanly).
export const config = {
  matcher: [
    '/((?!_next|sw.js|offline.html|manifest.webmanifest|icons|audio|offline-audio|api/cover|.*\\.(?:png|jpg|svg|ico|mp3|webp)).*)',
    '/(api(?!/cover)|trpc)(.*)',
  ],
};
