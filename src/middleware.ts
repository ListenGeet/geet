import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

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

export default clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();
});

// /api/cover is public and never reads the session, so it skips Clerk (faster, and the CDN can cache it cleanly).
export const config = {
  matcher: [
    '/((?!_next|sw.js|offline.html|manifest.webmanifest|icons|audio|offline-audio|api/cover|.*\\.(?:png|jpg|svg|ico|mp3|webp)).*)',
    '/(api(?!/cover)|trpc)(.*)',
  ],
};
