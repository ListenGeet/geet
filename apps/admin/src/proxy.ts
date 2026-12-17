import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse, type NextRequest } from 'next/server';
import { isPublicPath, noindex } from '@/lib/guard';

export default clerkMiddleware(async (auth, request: NextRequest) => {
  if (!isPublicPath(request.nextUrl.pathname)) {
    const { userId } = await auth();
    if (!userId) return noindex(NextResponse.redirect(new URL('/sign-in', request.url)));
  }
  return noindex(NextResponse.next());
});

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)', '/__clerk/(.*)'],
};
