# CTV Archive — Known Issues

## Critical

All critical issues from the original bootstrap have been resolved.

## Medium

All medium issues from the original bootstrap have been resolved.

## Low / Design Debt

| # | Issue | Status | Notes |
|---|---|---|---|
| 7 | All `<a href="#">` links are placeholders | **Partially Fixed** | Footer links now point to `/privacy`, `/terms`, `/contact`; event cards point to `/events/*`. Remaining hrefs are intentional placeholders for future routes. |
| 8 | Media thumbnails depend on external `lh3.googleusercontent.com` URLs | **Fixed** | `MediaGrid` now fetches from `/api/archive`, which returns presigned S3 URLs. Hardcoded external URLs removed. |
| 9 | No `password` reset / email verification flow | Open | Requires SMTP provider + token model integration. |
| 10 | `next.config.js` `experimental.optimizePackageImports` may warn on older Next.js | Open | Safe to ignore; remove when upgrading Next.js. |
| 11 | Dark mode toggle not present in UI | **Fixed** | Theme toggle added to `Header`; persists to `localStorage` and toggles `dark` class on `<html>`. |
| 12 | Next.js 14.2.35 flagged as outdated | Open | Upgrade to Next.js 14.2.35+ or 15 when dependencies allow. |
