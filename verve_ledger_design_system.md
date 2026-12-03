---
name: "Verve & Ledger"
description: "Warm editorial terracotta and deep forest green design system for a dual-discipline digital marketing and accounting service platform."
---

## Overview

Verve & Ledger pairs editorial warmth with financial precision for a boutique advisory and creative practice offering both Digital Marketing (Graphic Design) and Accounting (ITR, GST, and Return filing). The interface feels approachable yet authoritative—built on warm paper surfaces, crisp hairline borders, and disciplined typographic hierarchy so clients can inspect services, review practitioner credentials, and initiate inquiries without visual noise.

- **Audience:** Founders, small-to-midsize business owners, and independent professionals seeking reliable brand design and tax compliance under one roof.
- **Design Style:** Soft Architectural Minimalism—flat tonal layers, 1px hairline borders, generous breathing room, and tabular-numeral clarity.

## Colors

A warm terracotta primary anchors key calls to action and brand moments, balanced by a deep forest green secondary reserved for accounting, compliance, and verification states. Warm off-white surfaces keep reading comfortable across long-form credentials and service breakdowns.

- **Primary:** Warm terracotta (`#973311` light / `#FFB59F` dark) for primary actions, active navigation states, and brand highlights.
- **Secondary:** Deep forest (`#396759` light / `#A0D1BF` dark) for accounting badges, compliance indicators, and secondary accents.
- **Surfaces:** Warm alabaster (`#FFF8F6`) and crisp white (`#FFFFFF`) elevated containers separated by subtle warm-taupe hairlines (`#DEC0B8`).

```yaml
colors:
  accent-amber: "#D97706"
  success: "#1E6B52"
  on-success: "#FFFFFF"
  light:
    primary: "#973311"
    on-primary: "#FFFFFF"
    primary-container: "#B84A27"
    on-primary-container: "#FFECE7"
    secondary: "#396759"
    on-secondary: "#FFFFFF"
    secondary-container: "#B9EAD8"
    on-secondary-container: "#3D6B5D"
    tertiary: "#005C7A"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#00769B"
    on-tertiary-container: "#E1F3FF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FFF8F6"
    on-background: "#241916"
    surface: "#FFF8F6"
    surface-dim: "#EBD5D0"
    surface-bright: "#FFF8F6"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FFF1ED"
    surface-container: "#FFE9E4"
    surface-container-high: "#F9E4DE"
    surface-container-highest: "#F4DED8"
    on-surface: "#241916"
    surface-variant: "#FCDCD3"
    on-surface-variant: "#57423C"
    outline: "#8B716A"
    outline-variant: "#DEC0B8"
    inverse-surface: "#3A2D2A"
    inverse-on-surface: "#FFEDE8"
    inverse-primary: "#FFB59F"
  dark:
    primary: "#FFB59F"
    on-primary: "#5E1600"
    primary-container: "#B84A27"
    on-primary-container: "#FFECE7"
    secondary: "#A0D1BF"
    on-secondary: "#02382C"
    secondary-container: "#204F42"
    on-secondary-container: "#8FBFAE"
    tertiary: "#7DD1FA"
    on-tertiary: "#003547"
    tertiary-container: "#00769B"
    on-tertiary-container: "#E1F3FF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#1B110E"
    on-background: "#F4DED8"
    surface: "#1B110E"
    surface-dim: "#1B110E"
    surface-bright: "#443632"
    surface-container-lowest: "#160C09"
    surface-container-low: "#241916"
    surface-container: "#281D1A"
    surface-container-high: "#332724"
    surface-container-highest: "#3F322E"
    on-surface: "#F4DED8"
    surface-variant: "#57423C"
    on-surface-variant: "#DEC0B8"
    outline: "#A68B83"
    outline-variant: "#57423C"
    inverse-surface: "#F4DED8"
    inverse-on-surface: "#3A2D2A"
    inverse-primary: "#A53C1A"
```

## Typography

**Outfit** brings approachable geometric character to display headings and section titles. **Public Sans** handles body copy, form labels, and navigation with neutral legibility. **Roboto Mono** renders tax codes, turnaround SLAs, and metric figures with crisp alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Outfit"
    fontSize: 44px
    fontWeight: 600
    lineHeight: 50px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Outfit"
    fontSize: 34px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Outfit"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Outfit"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Public Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Public Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Public Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Public Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Public Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Public Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Roboto Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop layouts use a **Fixed-Max-Width Grid** (`1200px` max container) with 12 columns and `24px` gutters, collapsing to a single-column **Fluid Grid** below `768px`. An `8px` base spacing scale (with `4px` micro-steps) governs all internal card padding and section rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering** and **low-contrast hairline outlines** (`1px solid outline-variant`) rather than heavy drop shadows. Elevated cards sit on `surface-container-lowest` (`#FFFFFF`) over the warm `surface` (`#FFF8F6`) canvas, while nested sub-service panels step into `surface-container-low` (`#FFF1ED`).

## Shapes

**Soft Architectural** corners keep the interface structured without feeling rigid: `12px` (`md`) for primary cards and panels, `8px` (`DEFAULT`) for buttons and form inputs, `4px` (`sm`) for tags and badges, and `9999px` (`full`) for status pills and avatars.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and understated. Interactive controls respond within `120ms`, while expandable sub-service panels and drawers ease in over `220ms` using deceleration curves. No decorative loops or layout-thrashing animations; prefer `transform`, `opacity`, and color transitions.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Clear, grounded, and consultative. Avoid agency buzzwords ("elevate", "reimagine", "seamless"); speak directly about deliverables, timelines, and compliance accuracy.
- **Capitalisation:** Sentence case for headings, buttons, and form labels; Title Case only for proper service names (Digital Marketing, Graphic Design, Accounting, ITR / GST / Return).
- **Button and action labels:** Verb-led outcomes (`Request Service Quote`, `Explore Sub-Services`, `Book Consultation`), never generic `Submit` or `OK`.
- **Numbers & figures:** Use `tabular-nums` for turnaround days, pricing, and client counts.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
