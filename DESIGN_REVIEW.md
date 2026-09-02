# Design Review: CTV Archive Dashboard

Reviewed against: DESIGN.md  
Philosophy: Corporate / Modern Minimalism — Utility-First, authoritative, systematic  
Date: 2026-08-23

## Screenshots Captured

| Screenshot                                   | Breakpoint         | Description                              |
| -------------------------------------------- | ------------------ | ---------------------------------------- |
| `screenshots/review-login-desktop-1280.png`  | Desktop (1280×800) | Login page — centered card layout        |
| `screenshots/review-login-tablet-768.png`    | Tablet (768×1024)  | Login page — same card, scaled down      |
| `screenshots/review-login-mobile-375.png`    | Mobile (375×812)   | Login page — full-width, comfortable     |
| `screenshots/review-dashboard-desktop-1280.png` | Desktop (1280×800) | Dashboard with sidebar + media grid      |
| `screenshots/review-dashboard-tablet-768.png` | Tablet (768×1024)  | Dashboard — sidebar present, grid tightens |
| `screenshots/review-dashboard-mobile-375.png` | Mobile (375×812)   | Dashboard — sidebar hidden, content full-width |
| `screenshots/review-dashboard-filter-open-desktop-1280.png` | Desktop (1280×800) | Filter dropdown open state               |

> All screenshots are in `/Users/ctvinc/Desktop/ctvarch/screenshots/`.

## Summary

The dashboard structure and spacing closely match the DESIGN.md brief. The tri-font strategy is in place, Material Symbols load correctly, and the tonal-layering aesthetic is consistent. The biggest visual regression is broken thumbnails across the media grid due to Next.js image optimization failing on presigned S3 URLs. Dark mode also had no CSS variables, making the toggle ineffective.

## Must Fix

1. **Broken media thumbnails (400 errors)**: All `<Image>` presigned S3 URLs fail with 400 from `_next/image`. This is because Next.js image optimization cannot process the presigned MinIO URLs. See `screenshots/review-dashboard-desktop-1280.png` — all card thumbnails are broken. _Fix: Added `unoptimized` prop to `<Image>` in `src/components/media/MediaCard.tsx` and an `onError` fallback that shows a "No Preview" placeholder._

2. **Invalid CSP wildcard source**: `next.config.mjs` CSP header contains `https://*.s3.*.amazonaws.com`, which is invalid CSP syntax (wildcards may only appear in the leftmost subdomain). Browsers silently ignore this source. _Fix: Replaced with `https://*.s3.amazonaws.com`._

## Should Fix

1. **Dark mode toggle has no effect**: The header includes a theme toggle that adds/removes the `dark` class, but `globals.css` only defines `:root` tokens. There is no `.dark` class with alternate values, so the UI never changes. _Fix: Added `.dark` color tokens in `src/app/globals.css` mapped from DESIGN.md inverse tokens._

2. **Global search input is non-functional**: The header search field captures input but has no submit handler or search trigger. _Fix: Add an `onSubmit` or `onKeyDown` handler that routes to `/dashboard?q=` or calls `/api/search`._

3. **"View All" links to `/archive`**: The EventCardStrip "View All" link points to `/archive`, but no archive page route exists. _Fix: Either create `/archive` page or change href to an existing route like `/dashboard`._

## Could Improve

1. **Year filter buttons lack active state**: The sidebar and mobile drawer year buttons have hover styles but no selected/active state, so users get no feedback after clicking a year. _Add a `selectedYear` state and apply `text-primary font-bold` to the active button._

2. **Missing favicon**: Browser console shows 404 for `/favicon.ico`. _Add a favicon to `public/` or remove the request in `app/layout.tsx`._

3. **Filter dropdown close-on-select**: The filter listbox closes when an option is selected, which is correct, but focus is not returned to the trigger button. _Return focus to the filter button after selection for better keyboard flow._

## What Works Well

- **Token discipline**: Colors, spacing, typography, and radii all match DESIGN.md exactly. The 4px base unit and 24px container padding are consistent.
- **Layout rhythm**: Fixed sidebar + fluid content model is implemented cleanly. Header, sidebar, and footer borders align with the tonal-layering brief.
- **Component consistency**: Cards, buttons, and inputs share the same border, radius, and hover-shadow language.
- **Typography hierarchy**: Hanken Grotesk for headlines, Inter for body, JetBrains Mono for labels is correctly applied and visually distinct.
- **Responsive adaptation**: Sidebar correctly hides on mobile, and the mobile drawer component is wired up with Escape-key handling.
- **Accessibility foundations**: Landmarks (`header`, `nav`, `main`, `footer`), `aria-label`s, and focus management are in place. Keyboard Enter/Space on cards and filter options works.
