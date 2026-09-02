import NextAuth from 'next-auth';
import { authOptions } from '@/lib/auth';
import { authRateLimiter, getClientIdentifier } from '@/lib/rate-limit';

async function handler(req: Request, ctx: { params: Promise<{ nextauth: string[] }> }) {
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
