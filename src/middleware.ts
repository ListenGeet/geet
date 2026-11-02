import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

// Guests may browse the home page, search and playlists-by-link are signed-in only; everything social needs an account.
const isProtected = createRouteMatcher(['/library(.*)', '/playlists(.*)', '/friends(.*)', '/chat(.*)', '/inbox(.*)', '/jam(.*)', '/assistant(.*)', '/offline(.*)', '/admin(.*)', '/onboarding(.*)', '/p/(.*)', '/dev(.*)']);

export default clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();
});

export const config = {
  matcher: ['/((?!_next|sw.js|offline.html|manifest.webmanifest|icons|audio|offline-audio|.*\\.(?:png|jpg|svg|ico|mp3|webp)).*)', '/(api|trpc)(.*)'],
};
