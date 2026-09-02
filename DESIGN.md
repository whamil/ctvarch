---
name: Chronicle Archive
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#45464d'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#ba0035'
  on-secondary: '#ffffff'
  secondary-container: '#e21e49'
  on-secondary-container: '#fffbff'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#0b1c30'
  on-tertiary-container: '#75859d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#ffdada'
  secondary-fixed-dim: '#ffb3b6'
  on-secondary-fixed: '#40000c'
  on-secondary-fixed-variant: '#920028'
  tertiary-fixed: '#d3e4fe'
  tertiary-fixed-dim: '#b7c8e1'
  on-tertiary-fixed: '#0b1c30'
  on-tertiary-fixed-variant: '#38485d'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  display-lg:
    fontFamily: Hanken Grotesk
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  headline-sm:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-caps:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
  date-display:
    fontFamily: Hanken Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 32px
  headline-md-mobile:
    fontFamily: Hanken Grotesk
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  container-padding: 24px
  gutter-grid: 20px
  sidebar-width: 280px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 32px
---

## Brand & Style

The design system is engineered for the **CTV Archive**, a high-fidelity archival and event management platform. The brand personality is **authoritative, precise, and systematic**. It aims to evoke a sense of institutional trust and technological reliability for users managing vast amounts of broadcast data.

The visual style is **Corporate / Modern** with a slight lean toward **Minimalism**. It utilizes a "Utility-First" philosophy where information density is balanced by generous negative space and a rigid architectural grid. The aesthetic avoids unnecessary decoration, focusing instead on structural clarity, sharp execution, and functional hierarchy to facilitate quick scanning of dates, events, and media types.

## Colors

The palette is anchored by **Deep Navy (Slate 950)** to establish a professional, "database-grade" foundation. A high-contrast **Signal Red** is used sparingly as the primary brand accent for the "CTV" logotype and critical action states, ensuring immediate brand recognition.

- **Primary:** Deep Navy for text, primary buttons, and structural lines.
- **Secondary:** Signal Red for the brand mark and active live-stream indicators.
- **Slate/Neutral:** A scale of cool grays (Slate 50 to 500) defines the UI background, card surfaces, and secondary metadata.
- **Contrast:** Pure white is reserved for primary content containers to ensure maximum legibility against the slate backgrounds.

## Typography

This design system employs a tri-font strategy to balance impact, readability, and technical data display.

1.  **Hanken Grotesk (Headlines):** A sharp, contemporary grotesque used for brand elements, section headers, and the prominent date displays on event cards.
2.  **Inter (Body):** Used for all UI labels, descriptions, and list items to ensure high legibility at small sizes.
3.  **JetBrains Mono (Technical Labels):** Used for metadata, filter labels, and specific archival identifiers to emphasize the technical nature of the archive.

**Hierarchy Rules:**
- Use `date-display` for the large numerical day in event cards.
- Use `label-caps` for all navigational sidebar headers (e.g., "LATEST", "UPCOMING").
- Headlines larger than 24px should reduce by 15-20% on mobile devices to maintain layout integrity.

## Layout & Spacing

The layout utilizes a **Fixed Sidebar + Fluid Content** model. The left sidebar is fixed at 280px to house the primary navigation and filtering shortcuts, while the main content area utilizes a 12-column grid.

- **Grid:** 12 columns on desktop (1440px+), 8 columns on tablet, and 4 columns on mobile.
- **Gutters:** Fixed at 20px to maintain a compact, data-dense look.
- **Margins:** A standard 24px "safe area" padding is applied to all main containers.
- **Rhythm:** All spacing (padding/margin) is derived from a 4px base unit to ensure perfect alignment of borders and text baselines.

## Elevation & Depth

To maintain a professional and clean aesthetic, the design system avoids heavy shadows, instead relying on **Tonal Layering** and **Low-Contrast Outlines**.

- **Level 0 (Background):** Slate 50 (#F8FAFC) - The primary canvas.
- **Level 1 (Cards/Sidebar):** White (#FFFFFF) - Elevated via a 1px Slate 200 border.
- **Interactive States:** On hover, cards transition from a 1px border to a subtle, tight ambient shadow (0px 4px 12px rgba(15, 23, 42, 0.08)) to indicate interactivity without breaking the flat aesthetic.
- **Dividers:** Use 1px Slate 200 borders for all structural divisions (header to body, sidebar to content) as seen in the layout wireframe.

## Shapes

The shape language is **Soft**, striking a balance between the rigidity of a database and the approachability of a modern web application.

- **Standard Radius:** 4px (0.25rem) for all buttons, input fields, and small UI components.
- **Card Radius:** 8px (0.5rem) for event cards and content containers (rounded-lg) to create a clear visual distinction between structural elements and interactive content.
- **Search Bar:** Uses the standard 4px radius to maintain a professional, architectural look rather than a pill-shape.

## Components

### Buttons & Inputs
- **Primary Action:** Solid Deep Navy background with white Inter Medium text. 4px border radius.
- **Ghost Action:** 1px Slate 200 border, Deep Navy text. Used for secondary navigation like "ADMIN" or "SDE".
- **Search Input:** 1px Slate 200 border, Slate 400 placeholder text. Background is White.

### Event Cards (Horizontal/Small)
- **Top Section:** Features the `date-display` and month in JetBrains Mono.
- **Bottom Section:** Event name in Inter Bold, 12px.
- **Interaction:** Entire card surface is clickable. 1px border color darkens on hover.

### Media Poster Cards
- **Aspect Ratio:** 16:9 for the poster image.
- **Footer:** A white sub-container containing the `DATE` and `COVERAGE` type.
- **Labeling:** Metadata within the card body should use `label-caps` for category headers.

### Navigation Sidebar
- **Section Headers:** Bold, uppercase labels with a 1px bottom border spanning the width of the sidebar.
- **List Items:** Inter 14px, Slate 600 text. Active states use a 2px vertical Navy bar on the far left.

### Status Indicators
- **Live/Livestream:** A small Signal Red circle icon next to the text label to indicate real-time activity.