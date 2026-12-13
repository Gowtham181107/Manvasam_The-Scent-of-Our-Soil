---
name: "MANVASAM — Cinematic Nature & Living Heritage"
description: "An editorial luxury eco-tourism design system rooted in deep Tamil Nadu forest emeralds, warm handloom ivory, muted temple gold, and earthy terracotta."
---

## Overview

MANVASAM (*Rooted in the Soil. Connected to the World.*) is a rural tourism and livelihood ecosystem celebrating the agricultural and cultural heritage of Tamil Nadu, India. The visual language pairs **Cinematic Nature** with **Living Heritage**: deep forest-emerald surfaces evoke shaded coconut groves and misty Western Ghats valleys, contrasted against warm handloom-ivory editorial spreads, muted temple-gold accents, and earthy terracotta highlights.

The aesthetic rejects generic SaaS dashboards and templated booking grids in favor of asymmetrical editorial compositions, full-bleed landscape photography, generous whitespace, and literary serif typography.

## Colors

The palette anchors on **Dark Evergreen** (`#092A20`), **Deep Forest Green** (`#123D2B`), and **Warm Ivory** (`#F6F4E9`) as alternating editorial and workspace canvases, punctuated by **Earth Terracotta** (`#B86D4C`) and **Muted Antique Gold** (`#C2A56B`).

- **Dark Evergreen & Deep Forest:** Atmospheric dark surfaces for the Tourist hero, shared header shell, and role portal identity banners.
- **Warm Ivory & Natural Cream:** Sunlit paper-like surfaces for pilot village discovery, destination pages, and calm staff workspaces.
- **Earth Terracotta & Muted Antique Gold:** Restrained accents for primary Tourist CTAs, verification highlights, and regional coordinates.

```yaml
colors:
  emerald-deep: "#092A20"
  emerald-canopy: "#123D2B"
  emerald-moss: "#285C3F"
  leaf-green: "#79A94A"
  emerald-sage: "#285C3F"
  emerald-mist: "#B8C9A6"
  ivory-warm: "#F6F4E9"
  ivory-cream: "#FFFEF8"
  ivory-sand: "#EDEBDD"
  gold-muted: "#C2A56B"
  gold-bright: "#E0C589"
  gold-deep: "#775A19"
  terracotta: "#B86D4C"
  terracotta-deep: "#7A2F10"
  terracotta-soft: "#FFDBCF"
  forest-ink: "#183126"
  forest-muted: "#425249"
  light:
    primary: "#123D2B"
    on-primary: "#F6F4E9"
    primary-container: "#285C3F"
    on-primary-container: "#F6F4E9"
    secondary: "#775A19"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFEFD6"
    on-secondary-container: "#412D00"
    tertiary: "#994626"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFEDE8"
    on-tertiary-container: "#5C1A00"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#410002"
    background: "#F6F4E9"
    on-background: "#183126"
    surface: "#F6F4E9"
    surface-dim: "#EDEBDD"
    surface-bright: "#FFFEF8"
    surface-container-lowest: "#FFFEF8"
    surface-container-low: "#F6F4E9"
    surface-container: "#EDEBDD"
    surface-container-high: "#E3DAC8"
    surface-container-highest: "#D8D7C5"
    on-surface: "#183126"
    surface-variant: "#EDEBDD"
    on-surface-variant: "#285C3F"
    outline: "#5C7466"
    outline-variant: "#D8D7C5"
    inverse-surface: "#092A20"
    inverse-on-surface: "#F6F4E9"
    inverse-primary: "#B8C9A6"
    shadow: "#000000"
    scrim: "#092A20"
  dark:
    primary: "#C2A56B"
    on-primary: "#1A1204"
    primary-container: "#285C3F"
    on-primary-container: "#F6F4E9"
    secondary: "#E0C589"
    on-secondary: "#261900"
    secondary-container: "#412D00"
    on-secondary-container: "#FFDEA4"
    tertiary: "#D87652"
    on-tertiary: "#2B0800"
    tertiary-container: "#5C1A00"
    on-tertiary-container: "#FFDBCF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#092A20"
    on-background: "#F6F4E9"
    surface: "#123D2B"
    surface-dim: "#092A20"
    surface-bright: "#285C3F"
    surface-container-lowest: "#061F17"
    surface-container-low: "#123D2B"
    surface-container: "#194834"
    surface-container-high: "#285C3F"
    surface-container-highest: "#326B4B"
    on-surface: "#F6F4E9"
    surface-variant: "#285C3F"
    on-surface-variant: "#BACBA8"
    outline: "#B8C9A6"
    outline-variant: "#285C3F"
    inverse-surface: "#F6F4E9"
    inverse-on-surface: "#092A20"
    inverse-primary: "#123D2B"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

**Playfair Display** brings editorial authority to headlines and poetic pull-quotes. **Plus Jakarta Sans** provides crisp, accessible clarity for interface text, bilingual Tamil/Devanagari fallbacks, and staff workspaces. **PT Mono** handles coordinates, verification tags, and tabular metrics.

```yaml
typography:
  display-xl:
    fontFamily: "Playfair Display"
    fontSize: 64px
    fontWeight: 600
    lineHeight: 70px
    letterSpacing: -1.2px
  display-xl-mobile:
    fontFamily: "Playfair Display"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.5px
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 48px
    fontWeight: 600
    lineHeight: 54px
    letterSpacing: -0.8px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Playfair Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Playfair Display"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.4px
  label-sm:
    fontFamily: "PT Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.8px
  mono-metric:
    fontFamily: "PT Mono"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.5px
```

## Layout & Spacing

Desktop portals use an asymmetrical **12-column editorial grid** within a `1280px`–`1440px` canvas, allowing full-bleed photography to break the container while narrative copy stays bounded to `45–65ch`. Mobile adapts to a single-column **390px** editorial flow with generous vertical breathing room (`48px`–`64px` section rhythm).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section-md: 64px
  section-lg: 96px
  page-margin: 32px
```

## Elevation & Depth

Depth is achieved through **tonal surface alternation** (deep forest emerald vs. warm handloom ivory), **full-bleed photographic layering**, and **subtle dark-green atmospheric scrims** rather than drop shadows or SaaS card borders. Floating preview cards over photography use `1px` hairline borders in `outline-variant` with deep emerald translucent tinting.

## Shapes

Architectural, restrained corner radii honor handloom textiles and carved Chettinad timber: crisp `2px`–`4px` corners on editorial photography and buttons, with `9999px` pill geometry reserved exclusively for subtle region tags and interactive step indicators.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Transitions feel unhurried and botanical—like mist lifting off paddy fields. Hover states on imagery scale gently (`1.03`) over `500ms`, while interactive tabs and drawers respond crisply within `200ms`.

```yaml
motion:
  state-change:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 420ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  image-reveal:
    duration: 600ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Poetic, grounded, and respectful—never touristy or salesy. Speak of soil, monsoon rhythms, loom shuttles, and ancestral kitchens with quiet authority.
- **Capitalisation:** Sentence case for editorial headlines and body copy; tracked uppercase (`PT Mono`, `label-sm`) reserved for region coordinates, village names, and craft categories.
- **Action labels:** Inviting, verb-first phrases (*Explore Villages*, *Walk the Circuit*, *Reserve a Homestead*, *Meet the Artisans*), never generic *Submit* or *Book Now* SaaS copy.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do** alternate deep forest-emerald sections (`bg-emerald-canopy` / `bg-emerald-deep`) with warm ivory editorial spreads (`bg-ivory-warm` / `bg-ivory-sand`).
- **Do** use asymmetrical 2-column and overlapping editorial image compositions with generous whitespace.
- **Don't** create generic SaaS dashboards, symmetric 3-column icon-title-description grids, excessive rounded rectangles (`rounded-2xl`/`rounded-3xl`), artificial neon gradients, or cartoon illustrations.
