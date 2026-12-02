import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';
import { AUTHENTICATION_ENABLED } from '@/lib/auth-status';
import { isLocalDevelopmentAuthBypass } from '@/lib/local-development-auth';

function canBypassAuthLocally(req: {
  url: string;
  method: string;
  nextUrl: { pathname: string };
}) {
  if (!isLocalDevelopmentAuthBypass(req)) return false;

  const { pathname } = req.nextUrl;
  const isUiPage =
    pathname === '/dashboard' || pathname.startsWith('/dashboard/') ||
    pathname === '/projects' || pathname.startsWith('/projects/');
  const isDashboardReadApi =
    req.method === 'GET' &&
    (pathname === '/api/projects-calendar' ||
      pathname === '/api/videos' ||
      /^\/api\/videos\/[^/]+\/(stream|thumbnail)$/.test(pathname));

  return isUiPage || isDashboardReadApi;
}

export default withAuth(
  function middleware(req) {
    if (canBypassAuthLocally(req) && !req.nextUrl.pathname.startsWith('/api/')) {
      return NextResponse.next();
    }

    if (!AUTHENTICATION_ENABLED && ['/login', '/signup'].includes(req.nextUrl.pathname)) {
      return NextResponse.redirect(new URL('/', req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        if (canBypassAuthLocally(req)) return true;

        const isAuthPage = ['/login', '/signup'].includes(req.nextUrl.pathname);
        const isAuthRoute = req.nextUrl.pathname.startsWith('/api/auth');
        const isPublicApi = req.nextUrl.pathname.startsWith('/api/projects') || req.nextUrl.pathname.startsWith('/api/debug/jellyfin');
        if (isAuthPage || isAuthRoute || isPublicApi) return true;
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: ['/dashboard/:path*', '/projects/:path*', '/login/:path*', '/signup/:path*', '/api/:path*'],
};
