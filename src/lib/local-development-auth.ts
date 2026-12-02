import { AUTHENTICATION_ENABLED } from '@/lib/auth-status';

export function isLocalDevelopmentAuthBypass(request?: { url: string }): boolean {
    if (process.env.NODE_ENV !== 'development' || AUTHENTICATION_ENABLED) {
        return false;
    }

    if (!request) {
        return true;
    }

    const hostname = new URL(request.url).hostname.replace(/^\[|\]$/g, '');
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}