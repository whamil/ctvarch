import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { AUTHENTICATION_DISABLED_MESSAGE, AUTHENTICATION_ENABLED } from '@/lib/auth-status';
import { authRateLimiter, getClientIdentifier } from '@/lib/rate-limit';

async function handler(req: Request, ctx: { params: Promise<{ nextauth: string[] }> }) {
  const { pathname } = new URL(req.url);
  if (!AUTHENTICATION_ENABLED && req.method === 'POST' && pathname.endsWith('/callback/credentials')) {
    return NextResponse.json({ error: AUTHENTICATION_DISABLED_MESSAGE }, { status: 503 });
  }

  const identifier = getClientIdentifier(req);
  const rateLimit = authRateLimiter.check(identifier);
  if (!rateLimit.allowed) {
    return new Response(
      JSON.stringify({ error: 'Too many requests', retryAfterMs: rateLimit.retryAfterMs }),
      { status: 429, headers: { 'Content-Type': 'application/json' } }
    );
  }

  return NextAuth(authOptions)(req, ctx);
}

export { handler as GET, handler as POST };
