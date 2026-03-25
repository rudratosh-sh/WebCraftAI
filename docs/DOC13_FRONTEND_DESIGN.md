# Document 13: Frontend Design & UI/UX Guide
## Version: 1.0
## Style: Friendly & approachable — Stripe precision, Webflow/Framer warmth
## Mode: Light + Dark (system default with manual override)
## Ref: DOC1, DOC8, DOC11

---

# SECTION 0 — STITCH DESIGN FILES (GROUND TRUTH)

## 0.1 What Stitch Files Are

All screens for this product have been designed in Stitch and are located at:
`stich_designs/stitch_page_content_ui_sections_map_doc14/`

Each folder contains:
- `screen.png` — the visual design. This is the source of truth for how the screen looks.
- `code.html` — the HTML/CSS implementation. This is the fastest reference for markup structure.

## 0.2 Authority Hierarchy

When implementing any component or screen, follow this order of authority:

1. **Stitch screen.png** — How it looks. Layout, spacing, visual weight, colors.
   If screen.png and any doc disagree on appearance, screen.png wins.

2. **Stitch code.html** — How it is structured. Use the HTML structure and
   class organization as a guide. IMPORTANT: Stitch may use hardcoded hex values
   or different class names — always translate to DOC13 CSS custom properties.

3. **DOC13 (this document)** — Which tokens to use. Never use Stitch's hardcoded
   colors directly. Map them to the correct semantic token (e.g. if Stitch uses
   `#7c3aed`, use `var(--brand-primary)` instead).

4. **DOC14** — What content and copy to show. Data sources, empty states, loading states.

5. **DOC12** — Which files to create and which module owns this screen.

## 0.3 Translation Rule

When reading Stitch code.html, apply this translation:
- Stitch hex color → find matching DOC13 primitive token → use the semantic token
- Stitch inline style → convert to Tailwind utility class
- Stitch arbitrary px values → convert to nearest Tailwind spacing unit
- Stitch font-size in px → use DOC13 type scale class (text-sm, text-base, etc.)

## 0.4 Updated vs Original Folders

Some screens have two versions. Always use the `_updated` version:
- `ai_settings_updated/` supersedes `ai_settings/`
- `builder_chat_updated/` supersedes `builder_chat/`
- `admin_overview_with_analytics/` supersedes `admin_overview/`

The original versions are preserved for historical reference only.

## 0.5 Phase 2 Stitch Designs

These Stitch folders exist but are NOT in Phase 1 scope:
- `global_audit_log/` — Phase 2
- `global_search_results/` — Phase 2
- `revenue_analytics_deep_dive/` — Phase 2
- `ai_cost_monitor/` — Phase 2
- `advanced_code_editor_overlay/` — Phase 2
- `ai_builder_diff_viewer/` — Phase 2
- `deployment_logs/` — Phase 2
- `site_analytics/` — Phase 2
- `team_management/` — Phase 2
- `onboarding_flow/` — Phase 2
- `mobile_navigation_drawer/` — Phase 2
- `announcement_bar_topbar/` — Phase 2

Do not implement these in Phase 1. They are referenced here so they are not lost.

See DOC12 Phase 2 Feature Registry for when these will be built.

---

## Design Philosophy

Three words: **Friendly. Precise. Alive.**

Friendly — rounded corners, warm spacing, encouraging empty states. Never cold or corporate.
Precise — every element has a clear purpose. No decoration for decoration's sake.
Alive — subtle motion makes the product feel responsive and polished. Not flashy — alive.

Reference combination: Stripe's dashboard precision (clean tables, clear hierarchy, trustworthy forms) + Webflow/Framer warmth (generous whitespace, expressive marketing typography, crafted interactions).

Target audience: professional enough for agency owners, warm enough for solo entrepreneurs building their first website business.

What this is NOT: a dark hacker tool, an enterprise product, or a consumer app.

---

# SECTION 1 — COLOR SYSTEM

## 1.1 Primitive Color Ramps

All primitive tokens live in `:root`. They never change between light and dark mode — only semantic tokens switch.

```css
/* apps/web/app/globals.css */

/* ─── GRAY (anchor: #6B7280) ─── */
--color-gray-50:  #f9fafb;
--color-gray-100: #f3f4f6;
--color-gray-200: #e5e7eb;
--color-gray-300: #d1d5db;
--color-gray-400: #9ca3af;
--color-gray-500: #6b7280;
--color-gray-600: #4b5563;
--color-gray-700: #374151;
--color-gray-800: #1f2937;
--color-gray-900: #111827;
--color-gray-950: #030712;

/* ─── VIOLET (anchor: #7C3AED) — primary brand ─── */
--color-violet-50:  #f5f3ff;
--color-violet-100: #ede9fe;
--color-violet-200: #ddd6fe;
--color-violet-300: #c4b5fd;
--color-violet-400: #a78bfa;
--color-violet-500: #8b5cf6;
--color-violet-600: #7c3aed;
--color-violet-700: #6d28d9;
--color-violet-800: #5b21b6;
--color-violet-900: #4c1d95;
--color-violet-950: #2e1065;

/* ─── BLUE (anchor: #2563EB) — informational, links ─── */
--color-blue-50:  #eff6ff;
--color-blue-100: #dbeafe;
--color-blue-200: #bfdbfe;
--color-blue-300: #93c5fd;
--color-blue-400: #60a5fa;
--color-blue-500: #3b82f6;
--color-blue-600: #2563eb;
--color-blue-700: #1d4ed8;
--color-blue-800: #1e40af;
--color-blue-900: #1e3a8a;
--color-blue-950: #172554;

/* ─── EMERALD (anchor: #059669) — success ─── */
--color-emerald-50:  #ecfdf5;
--color-emerald-100: #d1fae5;
--color-emerald-200: #a7f3d0;
--color-emerald-300: #6ee7b7;
--color-emerald-400: #34d399;
--color-emerald-500: #10b981;
--color-emerald-600: #059669;
--color-emerald-700: #047857;
--color-emerald-800: #065f46;
--color-emerald-900: #064e3b;
--color-emerald-950: #022c22;

/* ─── AMBER (anchor: #D97706) — warning ─── */
--color-amber-50:  #fffbeb;
--color-amber-100: #fef3c7;
--color-amber-200: #fde68a;
--color-amber-300: #fcd34d;
--color-amber-400: #fbbf24;
--color-amber-500: #f59e0b;
--color-amber-600: #d97706;
--color-amber-700: #b45309;
--color-amber-800: #92400e;
--color-amber-900: #78350f;
--color-amber-950: #451a03;

/* ─── ROSE (anchor: #E11D48) — error / destructive ─── */
--color-rose-50:  #fff1f2;
--color-rose-100: #ffe4e6;
--color-rose-200: #fecdd3;
--color-rose-300: #fda4af;
--color-rose-400: #fb7185;
--color-rose-500: #f43f5e;
--color-rose-600: #e11d48;
--color-rose-700: #be123c;
--color-rose-800: #9f1239;
--color-rose-900: #881337;
--color-rose-950: #4c0519;
```

Reasoning for Violet as primary: Violet sits in the exact sweet spot between Webflow's purple-leaning brand warmth and the trustworthiness of a blue-adjacent color. It is distinct from every major competitor (Wix: blue, Squarespace: black, Webflow: blue). It photographs well in screenshots and feels modern without being trendy.

## 1.2 Semantic Tokens — Light Mode

```css
/* apps/web/app/globals.css — :root (light mode) */
:root {
  /* BACKGROUNDS */
  --bg-canvas:         var(--color-gray-50);
  --bg-surface:        #ffffff;
  --bg-surface-raised: var(--color-gray-50);
  --bg-overlay:        rgb(0 0 0 / 0.4);
  --bg-inverse:        var(--color-gray-900);

  /* INTERACTIVE BACKGROUNDS */
  --bg-primary:        var(--color-violet-600);
  --bg-primary-hover:  var(--color-violet-700);
  --bg-primary-active: var(--color-violet-800);
  --bg-secondary:      var(--color-gray-100);
  --bg-secondary-hover:var(--color-gray-200);
  --bg-danger:         var(--color-rose-600);
  --bg-danger-hover:   var(--color-rose-700);

  /* STATUS BACKGROUNDS */
  --bg-info:    var(--color-blue-50);
  --bg-success: var(--color-emerald-50);
  --bg-warning: var(--color-amber-50);
  --bg-error:   var(--color-rose-50);

  /* TEXT */
  --text-primary:    var(--color-gray-900);
  --text-secondary:  var(--color-gray-600);
  --text-tertiary:   var(--color-gray-400);
  --text-disabled:   var(--color-gray-300);
  --text-inverse:    var(--color-gray-50);
  --text-on-primary: #ffffff;
  --text-link:       var(--color-violet-600);
  --text-link-hover: var(--color-violet-700);
  --text-danger:     var(--color-rose-600);
  --text-success:    var(--color-emerald-600);
  --text-warning:    var(--color-amber-600);

  /* BORDERS */
  --border-default: var(--color-gray-200);
  --border-strong:  var(--color-gray-300);
  --border-input:   var(--color-gray-300);
  --border-focus:   var(--color-violet-500);
  --border-danger:  var(--color-rose-400);

  /* BRAND */
  --brand-primary:        var(--color-violet-600);
  --brand-primary-hover:  var(--color-violet-700);
  --brand-gradient-from:  var(--color-violet-500);
  --brand-gradient-to:    var(--color-blue-500);

  /* SHADOWS */
  --shadow-xs:    0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-sm:    0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  --shadow-md:    0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
  --shadow-lg:    0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  --shadow-focus: 0 0 0 3px rgb(124 58 237 / 0.2);

  /* RADIUS */
  --radius-sm:   4px;
  --radius-md:   8px;
  --radius-lg:   12px;
  --radius-xl:   16px;
  --radius-2xl:  24px;
  --radius-full: 9999px;

  /* GRADIENT */
  --gradient-brand: linear-gradient(135deg, var(--brand-gradient-from), var(--brand-gradient-to));
}
```

## 1.3 Semantic Tokens — Dark Mode

```css
/* apps/web/app/globals.css — dark mode */

/* Manual toggle: .dark class on <html> (set by ThemeProvider) */
.dark {
  /* BACKGROUNDS */
  --bg-canvas:         var(--color-gray-950);
  --bg-surface:        var(--color-gray-900);
  --bg-surface-raised: var(--color-gray-800);
  --bg-overlay:        rgb(0 0 0 / 0.6);
  --bg-inverse:        var(--color-gray-50);

  /* INTERACTIVE BACKGROUNDS */
  --bg-primary:        var(--color-violet-600);
  --bg-primary-hover:  var(--color-violet-500);
  --bg-primary-active: var(--color-violet-700);
  --bg-secondary:      var(--color-gray-800);
  --bg-secondary-hover:var(--color-gray-700);
  --bg-danger:         var(--color-rose-600);
  --bg-danger-hover:   var(--color-rose-500);

  /* STATUS BACKGROUNDS */
  --bg-info:    rgb(37 99 235 / 0.15);
  --bg-success: rgb(5 150 105 / 0.15);
  --bg-warning: rgb(217 119 6 / 0.15);
  --bg-error:   rgb(225 29 72 / 0.15);

  /* TEXT */
  --text-primary:    var(--color-gray-50);
  --text-secondary:  var(--color-gray-400);
  --text-tertiary:   var(--color-gray-600);
  --text-disabled:   var(--color-gray-700);
  --text-inverse:    var(--color-gray-900);
  --text-on-primary: #ffffff;
  --text-link:       var(--color-violet-400);
  --text-link-hover: var(--color-violet-300);
  --text-danger:     var(--color-rose-400);
  --text-success:    var(--color-emerald-400);
  --text-warning:    var(--color-amber-400);

  /* BORDERS */
  --border-default: var(--color-gray-800);
  --border-strong:  var(--color-gray-700);
  --border-input:   var(--color-gray-700);
  --border-focus:   var(--color-violet-400);
  --border-danger:  var(--color-rose-500);

  /* BRAND */
  --brand-primary:       var(--color-violet-400);
  --brand-primary-hover: var(--color-violet-300);

  /* SHADOWS — more opaque in dark mode */
  --shadow-xs:    0 1px 2px 0 rgb(0 0 0 / 0.2);
  --shadow-sm:    0 1px 3px 0 rgb(0 0 0 / 0.3), 0 1px 2px -1px rgb(0 0 0 / 0.3);
  --shadow-md:    0 4px 6px -1px rgb(0 0 0 / 0.4), 0 2px 4px -2px rgb(0 0 0 / 0.4);
  --shadow-lg:    0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -4px rgb(0 0 0 / 0.5);
  --shadow-focus: 0 0 0 3px rgb(167 139 250 / 0.25);
}

/* System preference: applies dark tokens when OS is dark AND user has not manually forced light mode */
@media (prefers-color-scheme: dark) {
  :root:not(.light) {
    --bg-canvas:         var(--color-gray-950);
    --bg-surface:        var(--color-gray-900);
    --bg-surface-raised: var(--color-gray-800);
    --bg-overlay:        rgb(0 0 0 / 0.6);
    --bg-inverse:        var(--color-gray-50);

    --bg-primary:        var(--color-violet-600);
    --bg-primary-hover:  var(--color-violet-500);
    --bg-primary-active: var(--color-violet-700);
    --bg-secondary:      var(--color-gray-800);
    --bg-secondary-hover:var(--color-gray-700);
    --bg-danger:         var(--color-rose-600);
    --bg-danger-hover:   var(--color-rose-500);

    --bg-info:    rgb(37 99 235 / 0.15);
    --bg-success: rgb(5 150 105 / 0.15);
    --bg-warning: rgb(217 119 6 / 0.15);
    --bg-error:   rgb(225 29 72 / 0.15);

    --text-primary:    var(--color-gray-50);
    --text-secondary:  var(--color-gray-400);
    --text-tertiary:   var(--color-gray-600);
    --text-disabled:   var(--color-gray-700);
    --text-inverse:    var(--color-gray-900);
    --text-on-primary: #ffffff;
    --text-link:       var(--color-violet-400);
    --text-link-hover: var(--color-violet-300);
    --text-danger:     var(--color-rose-400);
    --text-success:    var(--color-emerald-400);
    --text-warning:    var(--color-amber-400);

    --border-default: var(--color-gray-800);
    --border-strong:  var(--color-gray-700);
    --border-input:   var(--color-gray-700);
    --border-focus:   var(--color-violet-400);
    --border-danger:  var(--color-rose-500);

    --brand-primary:       var(--color-violet-400);
    --brand-primary-hover: var(--color-violet-300);

    --shadow-xs:    0 1px 2px 0 rgb(0 0 0 / 0.2);
    --shadow-sm:    0 1px 3px 0 rgb(0 0 0 / 0.3), 0 1px 2px -1px rgb(0 0 0 / 0.3);
    --shadow-md:    0 4px 6px -1px rgb(0 0 0 / 0.4), 0 2px 4px -2px rgb(0 0 0 / 0.4);
    --shadow-lg:    0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -4px rgb(0 0 0 / 0.5);
    --shadow-focus: 0 0 0 3px rgb(167 139 250 / 0.25);
  }
}
```

## 1.4 Brand Gradient

```css
--gradient-brand: linear-gradient(135deg, var(--brand-gradient-from), var(--brand-gradient-to));
/* = linear-gradient(135deg, #8b5cf6, #3b82f6) */
```

Usage rules — the gradient is used on EXACTLY these surfaces:
- Landing page hero element (one per page)
- Empty state illustrations (icon accent only)
- Primary CTA button hover enhancement (optional)

NEVER on: card backgrounds, page backgrounds, more than one element per viewport.

## 1.5 Tailwind Config — Color Extension

```typescript
// apps/web/tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Map semantic tokens to Tailwind utilities
        canvas:         'var(--bg-canvas)',
        surface:        'var(--bg-surface)',
        'surface-raised': 'var(--bg-surface-raised)',
        brand:          'var(--brand-primary)',
        'brand-hover':  'var(--brand-primary-hover)',
        border:         'var(--border-default)',
        'border-strong':'var(--border-strong)',
        'border-input': 'var(--border-input)',
        'border-focus': 'var(--border-focus)',
      },
      boxShadow: {
        xs:    'var(--shadow-xs)',
        sm:    'var(--shadow-sm)',
        md:    'var(--shadow-md)',
        lg:    'var(--shadow-lg)',
        focus: 'var(--shadow-focus)',
      },
      borderRadius: {
        sm:   'var(--radius-sm)',
        md:   'var(--radius-md)',
        lg:   'var(--radius-lg)',
        xl:   'var(--radius-xl)',
        '2xl':'var(--radius-2xl)',
      },
    },
  },
};

export default config;
```

---

# SECTION 2 — TYPOGRAPHY

## 2.1 Font Stack

```typescript
// apps/web/app/layout.tsx
import { Inter, JetBrains_Mono } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  weight: ['300', '400', '500', '600', '700', '800'],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500'],
  display: 'swap',
});

// Apply to <html>: className={`${inter.variable} ${jetbrainsMono.variable}`}
```

```css
/* apps/web/app/globals.css */
:root {
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-mono), 'JetBrains Mono', ui-monospace, monospace;
}

body {
  font-family: var(--font-sans);
  font-feature-settings: 'cv02', 'cv03', 'cv04', 'cv11'; /* Inter optical improvements */
}
```

No external font requests. No layout shift. Both fonts are loaded via `next/font` which self-hosts and inlines the font-face declarations.

## 2.2 Type Scale

```css
/* apps/web/app/globals.css */
:root {
  --text-xs:   0.75rem;   /* 12px — line-height: 1.5, tracking: 0.01em  */
  --text-sm:   0.875rem;  /* 14px — line-height: 1.5, tracking: 0        */
  --text-base: 1rem;      /* 16px — line-height: 1.6, tracking: 0        */
  --text-lg:   1.125rem;  /* 18px — line-height: 1.5, tracking: -0.01em  */
  --text-xl:   1.25rem;   /* 20px — line-height: 1.4, tracking: -0.01em  */
  --text-2xl:  1.5rem;    /* 24px — line-height: 1.3, tracking: -0.02em  */
  --text-3xl:  1.875rem;  /* 30px — line-height: 1.2, tracking: -0.02em  */
  --text-4xl:  2.25rem;   /* 36px — line-height: 1.1, tracking: -0.03em  */
  --text-5xl:  3rem;      /* 48px — line-height: 1.0, tracking: -0.03em  */
}
```

```typescript
// apps/web/tailwind.config.ts — extend fontSize
fontSize: {
  xs:   ['0.75rem',  { lineHeight: '1.5',  letterSpacing: '0.01em'  }],
  sm:   ['0.875rem', { lineHeight: '1.5',  letterSpacing: '0'        }],
  base: ['1rem',     { lineHeight: '1.6',  letterSpacing: '0'        }],
  lg:   ['1.125rem', { lineHeight: '1.5',  letterSpacing: '-0.01em'  }],
  xl:   ['1.25rem',  { lineHeight: '1.4',  letterSpacing: '-0.01em'  }],
  '2xl':['1.5rem',   { lineHeight: '1.3',  letterSpacing: '-0.02em'  }],
  '3xl':['1.875rem', { lineHeight: '1.2',  letterSpacing: '-0.02em'  }],
  '4xl':['2.25rem',  { lineHeight: '1.1',  letterSpacing: '-0.03em'  }],
  '5xl':['3rem',     { lineHeight: '1.0',  letterSpacing: '-0.03em'  }],
},
```

## 2.3 Font Weight Rules

| Weight | Usage |
|--------|-------|
| 300 | Marketing subtitle only — use sparingly |
| 400 | Body text, descriptions, form labels |
| 500 | UI labels, nav items, button text, table headers |
| 600 | Section headings within content |
| 700 | Page headings, card titles, modal titles |
| 800 | Hero display text on landing page only |

## 2.4 Typography Usage Rules (Strict)

| Element | Size | Weight | Color |
|---------|------|--------|-------|
| Page title (h1) | text-2xl | 700 | text-primary |
| Section heading (h2) | text-xl | 600 | text-primary |
| Card title | text-base | 600 | text-primary |
| Body text | text-sm | 400 | text-secondary |
| Form label | text-sm | 500 | text-primary |
| Helper / hint text | text-xs | 400 | text-tertiary |
| Navigation items | text-sm | 500 | text-secondary (active: text-primary) |
| Table headers | text-xs | 500 | text-tertiary, uppercase, tracking-wider |
| Badges / pills | text-xs | 500 | — |

Code / monospace treatment:
```html
<!-- Inline code: JetBrains Mono, text-sm, bg-surface-raised, px-1.5 py-0.5, rounded-sm -->
<code class="font-mono text-sm bg-[var(--bg-surface-raised)] px-1.5 py-0.5 rounded-sm">
  value
</code>
```

## 2.5 Marketing Typography (Landing Page Only)

```css
/* Hero headline — text-5xl on desktop, text-3xl on mobile */
.hero-headline {
  font-size: var(--text-5xl);
  font-weight: 800;
  line-height: 1.0;
  letter-spacing: -0.03em;
  color: var(--text-primary);
}

@media (max-width: 640px) {
  .hero-headline { font-size: var(--text-3xl); }
}

/* Gradient text — applied to ONE keyword in the hero headline only */
.gradient-text {
  background: var(--gradient-brand);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* Hero subheadline */
.hero-subheadline {
  font-size: var(--text-xl);   /* mobile: text-lg */
  font-weight: 400;
  color: var(--text-secondary);
}

/* Section headline */
.section-headline {
  font-size: var(--text-3xl);  /* mobile: text-2xl */
  font-weight: 700;
  letter-spacing: -0.02em;
}

/* Feature card title */
.feature-card-title {
  font-size: var(--text-lg);
  font-weight: 600;
}
```

Example hero headline usage:
```tsx
<h1 className="hero-headline">
  Build websites with <span className="gradient-text">AI</span>
</h1>
```

---

# SECTION 3 — SPACING, RADIUS & SHADOW SYSTEM

## 3.1 Named Spacing Tokens

Use Tailwind's default spacing scale (4px base unit) without modification. These named patterns are the standard for component padding:

| Token | Tailwind Classes | Pixels |
|-------|-----------------|--------|
| Component padding sm | `px-3 py-2` | 12px / 8px |
| Component padding md | `px-4 py-2.5` | 16px / 10px |
| Component padding lg | `px-5 py-3` | 20px / 12px |
| Section gap tight | `gap-3` | 12px |
| Section gap default | `gap-4` | 16px |
| Section gap loose | `gap-6` | 24px |
| Page section padding | `py-12` desktop / `py-8` mobile | 48px / 32px |
| Card padding | `p-5` | 20px |
| Modal padding | `p-6` | 24px |

## 3.2 Border Radius

```css
--radius-sm:   4px;    /* badges, tags, small inputs */
--radius-md:   8px;    /* buttons, inputs, small cards */
--radius-lg:   12px;   /* cards, panels, modals */
--radius-xl:   16px;   /* large cards, feature blocks on landing */
--radius-2xl:  24px;   /* hero elements on landing page */
--radius-full: 9999px; /* pills, avatars, toggle switches */
```

Rule: the larger the surface, the larger the radius. A 36px-height button uses `rounded-md`. A full-page modal container uses `rounded-lg`. Dashboard project cards use `rounded-xl`.

## 3.3 Shadow Scale

Shadows communicate elevation only — never decoration.

```css
--shadow-xs:    0 1px 2px 0 rgb(0 0 0 / 0.05);
--shadow-sm:    0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
--shadow-md:    0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
--shadow-lg:    0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
--shadow-focus: 0 0 0 3px rgb(124 58 237 / 0.2);
```

| Shadow | Use case |
|--------|----------|
| shadow-xs | Badges on colored backgrounds |
| shadow-sm | Default card, dropdown panel |
| shadow-md | Hover state of a card, active dropdown |
| shadow-lg | Modals, command palette, floating panels |
| shadow-focus | Focus ring on interactive elements |

Dark mode rule: never use shadow AND a visible border on the same element in dark mode. Use border in dark mode, shadow in light mode for elevated cards.

---

# SECTION 4 — COMPONENT LIBRARY RULES

## 4.1 Button

```tsx
// Anatomy: [icon?] [label] [spinner?]
// File: apps/web/components/ui/button.tsx (shadcn base + customization)

// Variants
const buttonVariants = cva(
  // Base: shared across all variants
  'inline-flex items-center justify-center font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:   'bg-[var(--bg-primary)] text-[var(--text-on-primary)] shadow-sm hover:bg-[var(--bg-primary-hover)] active:bg-[var(--bg-primary-active)]',
        secondary: 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-secondary-hover)]',
        ghost:     'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]',
        danger:    'bg-[var(--bg-danger)] text-[var(--text-on-primary)] shadow-sm hover:bg-[var(--bg-danger-hover)]',
        link:      'bg-transparent text-[var(--text-link)] underline-offset-4 hover:underline hover:text-[var(--text-link-hover)] p-0 h-auto',
      },
      size: {
        sm:   'h-8  px-3 text-xs  gap-1.5 rounded-md',
        md:   'h-9  px-4 text-sm  gap-2   rounded-md',
        lg:   'h-11 px-5 text-sm  gap-2   rounded-md',
        icon: 'h-9  w-9  p-0             rounded-md',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  }
);
```

Loading state: replace leading icon with a 16px animated ring. Never shift button width — reserve icon space.

```tsx
// Loading spinner (16px)
<svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
</svg>
```

Rules:
- Maximum ONE primary button visible per page section
- Danger variant requires a confirmation step — never fires immediately
- Icon-only buttons always have `aria-label` and a `<Tooltip>`
- Never put a loading spinner in a ghost button — use skeleton state instead

## 4.2 Input & Textarea

```tsx
// Anatomy: [label] [input field] [helper text | error message]
// Height: h-9 (36px) for single-line inputs — matches button md height

// Base input classes
const inputBase = [
  'w-full h-9 px-3 rounded-md text-sm',
  'bg-[var(--bg-surface)] text-[var(--text-primary)]',
  'border border-[var(--border-input)]',
  'placeholder:text-[var(--text-tertiary)]',
  'transition-colors duration-150',
  'hover:border-[var(--border-strong)]',
  'focus:outline-none focus:border-[var(--border-focus)] focus:shadow-focus',
  'disabled:bg-[var(--bg-canvas)] disabled:opacity-60 disabled:cursor-not-allowed',
].join(' ');

// Error state — add these classes when error is present
const inputError = 'border-[var(--border-danger)] focus:border-[var(--border-danger)] focus:shadow-[0_0_0_3px_rgb(225_29_72_/_0.15)]';
```

Label rules:
- Always above the input, never placeholder-only
- `text-sm font-medium text-[var(--text-primary)]`
- Required fields: asterisk `*` in `text-[var(--text-danger)]` after label — never "(required)"

```tsx
<label className="text-sm font-medium text-[var(--text-primary)]">
  Email address <span className="text-[var(--text-danger)]">*</span>
</label>
```

Helper / error text rules:
- Below input, `text-xs text-[var(--text-tertiary)]`
- On error: replaces helper text (not added below it), `text-xs text-[var(--text-danger)]`
- Error message is specific: "Must be at least 8 characters" not "Invalid input"

Textarea:
- `min-h-[80px] resize-y` — vertical resize only
- Same states as Input

## 4.3 Card

Three elevation levels:

```tsx
// flat — content inside a panel
const cardFlat = 'bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-xl';

// default — dashboard content cards
// Light: shadow-sm, no border. Dark: border-default, no shadow.
const cardDefault = 'bg-[var(--bg-surface)] rounded-xl shadow-sm dark:shadow-none dark:border dark:border-[var(--border-default)]';

// raised — hover state or emphasis
const cardRaised = 'bg-[var(--bg-surface-raised)] rounded-xl shadow-md';
```

Card anatomy with padding:
```tsx
<div className={cardDefault}>
  {/* CardHeader: pt-5 px-5 pb-0 */}
  <div className="pt-5 px-5 pb-0 flex items-start justify-between">
    <div>
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      {description && <p className="text-sm text-[var(--text-secondary)] mt-0.5">{description}</p>}
    </div>
    {action && <div>{action}</div>}
  </div>
  {/* CardContent: p-5 */}
  <div className="p-5">{children}</div>
  {/* CardFooter: pb-5 px-5 pt-0 */}
  {footer && <div className="pb-5 px-5 pt-0">{footer}</div>}
</div>
```

Rules:
- Never nest a card inside a card at the same elevation
- Never put a card inside a modal — use sections with dividers instead
- Dashboard cards use `rounded-xl` (not `rounded-lg`) — slightly softer

## 4.4 Badge / Status Badge

```tsx
// Semantic color variants only
const badgeVariants = cva(
  'inline-flex items-center gap-1.5 px-2 rounded-full text-xs font-medium h-5',
  {
    variants: {
      variant: {
        default: 'bg-[var(--color-gray-100)] text-[var(--color-gray-600)] dark:bg-[var(--color-gray-800)] dark:text-[var(--color-gray-400)]',
        info:    'bg-[var(--bg-info)] text-[var(--color-blue-700)] dark:text-[var(--color-blue-300)]',
        success: 'bg-[var(--bg-success)] text-[var(--color-emerald-700)] dark:text-[var(--color-emerald-300)]',
        warning: 'bg-[var(--bg-warning)] text-[var(--color-amber-700)] dark:text-[var(--color-amber-300)]',
        danger:  'bg-[var(--bg-error)] text-[var(--color-rose-700)] dark:text-[var(--color-rose-300)]',
      },
    },
    defaultVariants: { variant: 'default' },
  }
);

// Build status badge variants
const buildStatusVariant: Record<string, string> = {
  idle:      'default',
  queued:    'info',
  running:   'info',
  completed: 'success',
  failed:    'danger',
  published: 'success',
};

// Status dot (6px circle, same color as text, shown for active/running states)
<span className="w-1.5 h-1.5 rounded-full bg-current" />
```

Build status dot animations:
```css
/* queued: pulse */
.dot-queued { animation: pulse 1.5s ease-in-out infinite; }

/* running: spin */
.dot-running { animation: spin 1s linear infinite; }
```

## 4.5 Data Table

```tsx
// Column header: text-xs font-medium text-[var(--text-tertiary)] uppercase tracking-wider
// Row height: h-14 (56px)
// Row hover: bg-[var(--bg-surface-raised)] transition-colors duration-100
// Action column: opacity-0 group-hover:opacity-100 transition-opacity

// Table structure
<table className="w-full">
  <thead>
    <tr className="border-b border-[var(--border-default)]">
      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--text-tertiary)] uppercase tracking-wider">
        Name
        {/* Sort indicator — shows on hover + when sorted */}
        <ChevronUp className="inline w-3 h-3 ml-1 opacity-0 group-hover:opacity-100" />
      </th>
      {/* Numeric columns: text-right */}
      <th className="px-4 py-3 text-right text-xs font-medium text-[var(--text-tertiary)] uppercase tracking-wider">
        Amount
      </th>
    </tr>
  </thead>
  <tbody>
    <tr className="group h-14 border-b border-[var(--border-default)] hover:bg-[var(--bg-surface-raised)] transition-colors duration-100">
      <td className="px-4 py-0 text-sm text-[var(--text-primary)]">...</td>
      {/* Action column — right-aligned, visible on row hover only */}
      <td className="px-4 py-0 text-right opacity-0 group-hover:opacity-100 transition-opacity">
        <DropdownMenu>...</DropdownMenu>
      </td>
    </tr>
  </tbody>
</table>
```

Pagination:
```tsx
<div className="flex items-center justify-between px-4 py-3 border-t border-[var(--border-default)]">
  <p className="text-sm text-[var(--text-tertiary)]">
    Showing {start}–{end} of {total} results
  </p>
  <div className="flex items-center gap-2">
    {/* Page size selector: 10, 25, 50 */}
    <Select value={perPage} onValueChange={setPerPage}>...</Select>
    <Button variant="ghost" size="icon" disabled={page === 1}><ChevronLeft /></Button>
    <span className="text-sm text-[var(--text-secondary)]">{page} / {totalPages}</span>
    <Button variant="ghost" size="icon" disabled={page === totalPages}><ChevronRight /></Button>
  </div>
</div>
```

Table empty state (240px min-height, centered):
```tsx
<tr>
  <td colSpan={columns.length}>
    <div className="flex flex-col items-center justify-center min-h-[240px] gap-3">
      <Icon className="w-12 h-12 text-[var(--text-tertiary)]" />
      <p className="text-sm font-medium text-[var(--text-primary)]">{emptyTitle}</p>
      <p className="text-sm text-[var(--text-secondary)]">{emptyDescription}</p>
      {emptyAction && <Button variant="primary" size="sm">{emptyAction}</Button>}
    </div>
  </td>
</tr>
```

## 4.6 Dropdown / Select / Combobox

```tsx
// Panel rules
const dropdownPanel = [
  'min-w-[var(--radix-dropdown-trigger-width)]',
  'max-h-[240px] overflow-y-auto',
  'bg-[var(--bg-surface-raised)]',
  'border border-[var(--border-default)]',
  'rounded-lg shadow-md',
  'p-1',
].join(' ');

// Item: h-9, px-2, rounded-md within panel
const dropdownItem = [
  'flex items-center h-9 px-2 rounded-md text-sm',
  'text-[var(--text-primary)] cursor-pointer',
  'hover:bg-[var(--bg-secondary)]',
  'data-[disabled]:text-[var(--text-tertiary)] data-[disabled]:cursor-not-allowed',
].join(' ');

// Active item: checkmark on right
const dropdownItemActive = 'text-[var(--brand-primary)] font-medium';

// Group label
const dropdownGroupLabel = 'px-2 py-1 text-xs font-medium text-[var(--text-tertiary)] uppercase tracking-wider';
```

Search input appears at top when item count > 8:
```tsx
{items.length > 8 && (
  <div className="p-1 border-b border-[var(--border-default)] mb-1">
    <Input placeholder="Search..." className="h-8 text-xs" />
  </div>
)}
```

## 4.7 Modal / Dialog

```tsx
// Sizes
const dialogSizes = {
  sm:   'max-w-[400px]',   // confirmation dialogs, simple forms
  md:   'max-w-[540px]',   // standard forms, settings (default)
  lg:   'max-w-[720px]',   // complex forms, multi-step flows
  full: 'max-w-[90vw]',    // never use on mobile
};

// Anatomy
<DialogContent className={cn('rounded-lg p-0 overflow-hidden', dialogSizes[size])}>
  {/* Header */}
  <div className="flex items-start justify-between p-6 pb-4">
    <div>
      <DialogTitle className="text-lg font-bold text-[var(--text-primary)]">{title}</DialogTitle>
      {description && <DialogDescription className="text-sm text-[var(--text-secondary)] mt-1">{description}</DialogDescription>}
    </div>
    <DialogClose className="rounded-md p-1 hover:bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
      <X className="w-4 h-4" />
    </DialogClose>
  </div>
  {/* Body — scrollable, max-height 70vh */}
  <div className="px-6 overflow-y-auto max-h-[70vh]">{children}</div>
  {/* Footer — right-aligned: cancel (ghost) + confirm */}
  <div className="flex items-center justify-end gap-2 p-6 pt-4 border-t border-[var(--border-default)]">
    <DialogClose asChild>
      <Button variant="ghost">Cancel</Button>
    </DialogClose>
    <Button variant={isDangerous ? 'danger' : 'primary'} onClick={onConfirm}>
      {confirmLabel}
    </Button>
  </div>
</DialogContent>
```

Rules:
- Cancel on left, confirm on right in footer
- Never open a modal from inside another modal
- Always trap focus within modal when open
- ESC key closes the modal
- Clicking backdrop closes the modal (except destructive confirmations)

## 4.8 Toast / Notification

```tsx
// Variants
const toastVariants = {
  default: 'bg-[var(--bg-surface-raised)] border border-[var(--border-default)] text-[var(--text-primary)]',
  success: 'bg-[var(--bg-success)] border border-[var(--color-emerald-200)] text-[var(--color-emerald-800)] dark:text-[var(--color-emerald-200)]',
  error:   'bg-[var(--bg-error)] border border-[var(--color-rose-200)] text-[var(--color-rose-800)] dark:text-[var(--color-rose-200)]',
  warning: 'bg-[var(--bg-warning)] border border-[var(--color-amber-200)] text-[var(--color-amber-800)] dark:text-[var(--color-amber-200)]',
};

// Positioning: bottom-right, stacked upward, gap-2
// Duration: default 4s, error 7s, with-action: no auto-dismiss
// Max 3 toasts visible — oldest auto-dismissed when 4th appears
```

Rules:
- Never use toast for critical blocking errors — use inline error messages
- Never use toast to confirm destructive actions — use modal

## 4.9 Empty States

Every empty state: icon (48px) + title + description + optional CTA.

```tsx
// Reusable EmptyState component pattern
function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="w-12 h-12 flex items-center justify-center">
        <Icon className="w-12 h-12 text-[var(--text-tertiary)]" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-[var(--text-primary)]">{title}</p>
        <p className="text-sm text-[var(--text-secondary)] max-w-[280px]">{description}</p>
      </div>
      {action && <Button variant="primary" size="sm" className="mt-1">{action}</Button>}
    </div>
  );
}
```

Defined empty states:

| Page | Icon | Title | Description | CTA |
|------|------|-------|-------------|-----|
| Dashboard (no projects) | FolderOpen | "Start building something" | "Describe your idea and let AI build your first website." | "Create your first project" |
| Admin templates (none) | LayoutTemplate | "No templates yet" | "Add starter templates so users can kick off their projects faster." | "Add template" (admin only) |
| Admin transactions (none) | Receipt | "No transactions yet" | "Payments will appear here once users subscribe." | none |
| Notifications (none) | Bell | "You're all caught up" | "Notifications will appear here when something needs your attention." | none |
| Files (none) | FolderOpen | "No files uploaded" | "Upload images and assets to use in your project." | "Upload file" |

Icon rules: 48px always. Color: `text-[var(--text-tertiary)]`. Never colored illustrations — icon + semantic color only.

## 4.10 Form Layout

Single-column form (modals, sidebars):
```tsx
<form className="flex flex-col gap-4">
  {/* Section divider for forms with >6 fields */}
  <div className="border-t border-[var(--border-default)] pt-4">
    <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Section Title</h4>
    {/* fields */}
  </div>
</form>
```

Two-column form (settings pages — Stripe pattern):
```tsx
<div className="flex gap-8">
  {/* Label column: 240px fixed */}
  <div className="w-60 flex-shrink-0">
    <label className="text-sm font-medium text-[var(--text-primary)]">{label}</label>
    <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{hint}</p>
  </div>
  {/* Input column: fills remaining */}
  <div className="flex-1">{input}</div>
</div>
```

Form section structure:
```tsx
<section className="space-y-6">
  <div>
    <h3 className="text-base font-semibold text-[var(--text-primary)]">{sectionTitle}</h3>
    <p className="text-sm text-[var(--text-secondary)] mt-0.5">{sectionDescription}</p>
    <div className="border-t border-[var(--border-default)] mt-4" />
  </div>
  <div className="space-y-6">
    {/* Two-column form rows */}
  </div>
</section>
```

---

# SECTION 5 — PAGE LAYOUT PATTERNS

## 5.1 Dashboard Shell

```
┌─────────────────────────────────────────────────────┐
│  SIDEBAR (240px fixed, full height, bg-surface)      │
│  border-r border-[var(--border-default)]             │
│  ┌───────────────────────────────────────────────┐   │
│  │ Logo area (h-14, px-4, border-b)              │   │
│  │ Nav groups (px-3, pt-4)                       │   │
│  │   Group label: text-xs uppercase text-tertiary│   │
│  │   Nav item: h-9 px-3 rounded-md               │   │
│  │             icon(16px) + label text-sm        │   │
│  │                              ↕ flex-1         │   │
│  │ Plan badge (px-3 pb-3)                        │   │
│  │ User row (h-14, px-3, border-t)               │   │
│  └───────────────────────────────────────────────┘   │
│                                                       │
│  MAIN AREA (flex-1, overflow-y-auto, bg-canvas)      │
│  ┌───────────────────────────────────────────────┐   │
│  │ PAGE HEADER (h-14, px-6, border-b, bg-surface)│   │
│  │  Page title text-xl font-bold + right actions │   │
│  └───────────────────────────────────────────────┘   │
│  ┌───────────────────────────────────────────────┐   │
│  │ PAGE CONTENT (p-6)                            │   │
│  └───────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

```tsx
// Sidebar nav item — active state
const navItemBase = 'flex items-center gap-3 h-9 px-3 rounded-md text-sm font-medium transition-colors duration-150 cursor-pointer';
const navItemDefault = 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]';
const navItemActive = [
  'text-[var(--text-primary)]',
  'bg-[var(--color-violet-600)]/8',          // brand-primary at 8% opacity
  'relative',
  // Left border via pseudo-element
  'before:absolute before:left-0 before:top-1 before:bottom-1',
  'before:w-0.5 before:rounded-full before:bg-[var(--brand-primary)]',
].join(' ');

// Active icon color: text-[var(--brand-primary)]
// Default icon color: text-[var(--text-tertiary)]
```

Sidebar nav group label:
```tsx
<p className="px-3 mb-1 text-xs font-medium uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
  {groupLabel}
</p>
```

Plan badge (bottom of sidebar):
```tsx
<div className="mx-3 p-3 rounded-lg bg-[var(--bg-surface-raised)] border border-[var(--border-default)]">
  <div className="flex items-center justify-between mb-2">
    <span className="text-xs font-medium text-[var(--text-primary)]">{planName}</span>
    <Badge variant="info" className="text-[10px]">Pro</Badge>
  </div>
  {/* Credits usage bar */}
  <div className="h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
    <div
      className="h-full rounded-full bg-[var(--brand-primary)] transition-all duration-300"
      style={{ width: `${(creditsUsed / creditsTotal) * 100}%` }}
    />
  </div>
  <p className="text-[10px] text-[var(--text-tertiary)] mt-1">{creditsUsed} / {creditsTotal} credits used</p>
</div>
```

Mobile sidebar (< 768px): slide-over drawer with backdrop overlay. Toggle button in page header.

## 5.2 Admin Shell

Identical to Dashboard Shell with two differences:
- "ADMIN" label above nav items: `text-xs font-medium uppercase tracking-wider text-[var(--text-tertiary)] px-3 mb-3`
- "Back to dashboard" link at bottom of sidebar (above user row): ghost button with ArrowLeft icon

## 5.3 Settings Page Pattern (Stripe-inspired)

```
┌────────────────────────────────────────────────────────┐
│ SETTINGS LAYOUT (max-w-4xl mx-auto px-6 py-8)          │
│ ┌──────────────┐  ┌──────────────────────────────────┐ │
│ │ SETTINGS NAV │  │ SETTINGS CONTENT                 │ │
│ │ (w-48)       │  │ (flex-1, space-y-10)             │ │
│ │ sticky top-8 │  │                                  │ │
│ │              │  │ [Section]                        │ │
│ │ Tab item:    │  │   Title + description            │ │
│ │ h-9 px-3     │  │   border-t                       │ │
│ │ rounded-md   │  │   [Two-column form rows]         │ │
│ │ text-sm      │  │                                  │ │
│ │ font-medium  │  │ [Section]                        │ │
│ │              │  │   ...                            │ │
│ │              │  │                                  │ │
│ │              │  │ [Save button — right-aligned]    │ │
│ │              │  │  appears only when form is dirty │ │
│ └──────────────┘  └──────────────────────────────────┘ │
└────────────────────────────────────────────────────────┘
```

```tsx
// Settings nav item
const settingsNavItem = 'flex items-center h-9 px-3 rounded-md text-sm font-medium transition-colors duration-150';
const settingsNavDefault = 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-raised)] hover:text-[var(--text-primary)]';
const settingsNavActive = 'bg-[var(--bg-surface-raised)] text-[var(--text-primary)]';

// Save button behavior
// Hidden when form is untouched (isDirty === false)
// Appears with fade-in (opacity-0 → opacity-100, duration-200) when any field changes
// "Save changes" label with loading state during submit
// On success: toast + button returns to hidden
{isDirty && (
  <div className="flex justify-end pt-4 border-t border-[var(--border-default)] animate-in fade-in duration-200">
    <Button variant="primary" type="submit" loading={isSubmitting}>
      Save changes
    </Button>
  </div>
)}
```

## 5.4 Data List Page Pattern

```
┌────────────────────────────────────────────────┐
│ PAGE HEADER (h-14, px-6, border-b)             │
│  Title (text-xl font-bold) + right actions     │
├────────────────────────────────────────────────┤
│ FILTER BAR (px-6 py-3, bg-surface, border-b)   │
│  [Search 280px] [Status ▼] [Plan ▼] [Date ▼]  │
│                              [X results] →     │
├────────────────────────────────────────────────┤
│ DATA TABLE (full width)                        │
├────────────────────────────────────────────────┤
│ PAGINATION (px-4 py-3, border-t)               │
└────────────────────────────────────────────────┘
```

Filter bar:
```tsx
<div className="flex items-center gap-3 px-6 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-default)]">
  {/* Search — left-aligned, 280px, search icon inside */}
  <div className="relative w-[280px]">
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]" />
    <Input className="pl-9" placeholder="Search..." />
  </div>
  {/* Filter dropdowns */}
  <Select placeholder="Status" />
  <Select placeholder="Plan" />
  {/* Result count — far right */}
  <span className="ml-auto text-sm text-[var(--text-tertiary)]">{total} results</span>
</div>
```

## 5.5 Stats / Overview Page Pattern

```tsx
// Stat cards grid: 4 col desktop, 2 col tablet, 1 col mobile
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
  {stats.map(stat => (
    <div key={stat.label} className={cardDefault}>
      <div className="p-5 flex items-start gap-4">
        {/* Icon: 20px in 40px rounded-lg bg-info */}
        <div className="w-10 h-10 rounded-lg bg-[var(--bg-info)] flex items-center justify-center flex-shrink-0">
          <stat.icon className="w-5 h-5 text-[var(--brand-primary)]" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--text-secondary)] truncate">{stat.label}</p>
          <p className="text-2xl font-bold text-[var(--text-primary)] mt-0.5">{stat.value}</p>
          {/* Trend */}
          {stat.trend && (
            <p className={cn('text-sm mt-0.5', stat.trend > 0 ? 'text-[var(--text-success)]' : 'text-[var(--text-danger)]')}>
              {stat.trend > 0 ? '↑' : '↓'} {Math.abs(stat.trend)}%
            </p>
          )}
        </div>
      </div>
    </div>
  ))}
</div>
```

---

# SECTION 6 — BUILDER UI DESIGN

## 6.1 Builder Layout

```
┌─────────────────────────────────────────────────────────────────┐
│ TOP BAR (h-12, sticky, bg-surface, border-b)                    │
│ [← Back] [Project Name ▼] [Build Status badge]                  │
│                            [Preview ↗] [Publish]                │
├──────────────────────┬──────────────────────────────────────────┤
│ LEFT PANEL           │  PREVIEW FRAME (flex-1)                  │
│ w-[360px] flex-shrink-0  bg-canvas                              │
│ bg-surface           │                                          │
│ border-r             │  [Viewport toggle — floating, centered]  │
│                      │   Mobile | Tablet | Desktop              │
│ [Chat history]       │                                          │
│ flex-1 overflow-y-auto  [iframe — rounded-xl shadow-lg]         │
│                      │   border border-[var(--border-default)]  │
│ [Input area]         │                                          │
│ border-t p-3         │  [Inspect toggle — bottom-right]         │
│ bg-surface           │                                          │
└──────────────────────┴──────────────────────────────────────────┘
```

```tsx
// Top bar
<header className="h-12 flex items-center justify-between px-4 bg-[var(--bg-surface)] border-b border-[var(--border-default)] sticky top-0 z-10">
  <div className="flex items-center gap-3">
    <Button variant="ghost" size="icon" asChild>
      <Link href="/dashboard"><ArrowLeft className="w-4 h-4" /></Link>
    </Button>
    {/* Editable project name */}
    <button className="text-sm font-medium text-[var(--text-primary)] hover:text-[var(--brand-primary)] flex items-center gap-1">
      {projectName} <ChevronDown className="w-3 h-3 text-[var(--text-tertiary)]" />
    </button>
    <BuildStatusBadge status={buildStatus} elapsed={elapsed} />
  </div>
  <div className="flex items-center gap-2">
    <Button variant="ghost" size="sm">
      <ExternalLink className="w-4 h-4 mr-1.5" /> Preview
    </Button>
    <Button variant="primary" size="sm">Publish</Button>
  </div>
</header>

// Left panel input area
<div className="border-t border-[var(--border-default)] p-3 bg-[var(--bg-surface)]">
  <Textarea
    className="min-h-[72px] resize-none text-sm"
    placeholder="Describe what you want to build or change..."
  />
  <div className="flex items-center justify-between mt-2">
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" className="h-7 w-7">
        <Paperclip className="w-4 h-4" />
      </Button>
    </div>
    <div className="flex items-center gap-2">
      <span className="text-xs text-[var(--text-tertiary)]">{credits} credits remaining</span>
      {isBuilding
        ? <Button variant="danger" size="sm" onClick={onStop}>Stop</Button>
        : <Button variant="primary" size="sm" onClick={onSend}>Send</Button>
      }
    </div>
  </div>
</div>
```

## 6.2 Chat Message Types

### User Message
```tsx
// Right-aligned, violet bubble
<div className="flex justify-end px-4 py-1">
  <div className="max-w-[80%] bg-[var(--bg-primary)] text-white rounded-2xl rounded-br-sm px-4 py-3 text-sm">
    {content}
  </div>
</div>
```

### Assistant Text Message
```tsx
// Left-aligned, no bubble, markdown rendered
<div className="flex gap-2 px-4 py-2">
  <div className="w-6 h-6 rounded-full bg-[var(--bg-info)] flex items-center justify-center flex-shrink-0 mt-0.5">
    <Sparkles className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
  </div>
  <div className="flex-1 text-sm text-[var(--text-primary)] prose prose-sm max-w-none">
    <ReactMarkdown>{content}</ReactMarkdown>
  </div>
</div>
```

### Thinking Message
```tsx
// Italic, text-tertiary, collapsible
<div className="flex gap-2 px-4 py-1">
  {/* Animated 3-dot thinking indicator */}
  <div className="flex items-center gap-0.5 mt-1 flex-shrink-0">
    <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-tertiary)] dot-1" />
    <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-tertiary)] dot-2" />
    <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-tertiary)] dot-3" />
  </div>
  <div className="flex-1">
    <button className="flex items-center gap-1 text-xs italic text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]">
      Thinking (step {iteration})
      <ChevronDown className={cn('w-3 h-3 transition-transform duration-200', open && 'rotate-180')} />
    </button>
    {open && (
      <pre className="mt-1 text-xs text-[var(--text-tertiary)] font-mono bg-[var(--bg-surface-raised)] rounded-md p-2 max-h-48 overflow-y-auto whitespace-pre-wrap">
        {content}
      </pre>
    )}
  </div>
</div>
```

### Tool Call Message
```tsx
// Code-like, bg-surface-raised, JetBrains Mono
<div className="px-4 py-0.5">
  <div className="bg-[var(--bg-surface-raised)] border border-[var(--border-default)] rounded-lg px-3 py-2">
    <button className="flex items-center gap-2 w-full text-left">
      <Wrench className="w-3 h-3 text-[var(--text-tertiary)] flex-shrink-0" />
      <span className="font-mono text-xs text-[var(--color-blue-600)] dark:text-[var(--color-blue-400)]">
        {tool}
      </span>
      <span className="font-mono text-xs text-[var(--text-tertiary)] truncate flex-1">
        {JSON.stringify(params).slice(0, 60)}
      </span>
      <ChevronDown className={cn('w-3 h-3 text-[var(--text-tertiary)] flex-shrink-0 transition-transform duration-200', open && 'rotate-180')} />
    </button>
    {open && (
      <pre className="mt-2 pt-2 border-t border-[var(--border-default)] text-xs font-mono text-[var(--text-secondary)] whitespace-pre-wrap max-h-32 overflow-y-auto">
        {JSON.stringify(params, null, 2)}
      </pre>
    )}
  </div>
</div>
```

### Tool Result Message
```tsx
// Compact, below tool call, success/error bg
<div className="px-4 pb-1">
  <div className={cn(
    'flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-mono',
    success
      ? 'bg-[var(--bg-success)] text-[var(--color-emerald-700)] dark:text-[var(--color-emerald-300)]'
      : 'bg-[var(--bg-error)] text-[var(--color-rose-700)] dark:text-[var(--color-rose-300)]'
  )}>
    {success
      ? <CheckCircle className="w-3 h-3 flex-shrink-0" />
      : <XCircle className="w-3 h-3 flex-shrink-0" />
    }
    <span className="truncate">{output}</span>
  </div>
</div>
```

### Action Message (high-level progress)
```tsx
// Full-width subtle bar with progress
<div className="px-4 py-1">
  <div className="flex items-center gap-2 bg-[var(--bg-info)] rounded-md px-3 py-2">
    {isComplete
      ? <CheckCircle className="w-4 h-4 text-[var(--text-success)] flex-shrink-0" />
      : <Loader2 className="w-4 h-4 text-[var(--brand-primary)] animate-spin flex-shrink-0" />
    }
    <span className="text-xs text-[var(--color-blue-700)] dark:text-[var(--color-blue-300)] flex-1">
      {action}
    </span>
    {progress !== undefined && (
      <span className="text-xs text-[var(--text-tertiary)]">{progress}%</span>
    )}
  </div>
</div>
```

### Error Message
```tsx
// Full-width alert
<div className="px-4 py-1">
  <div className="bg-[var(--bg-error)] border border-[var(--border-danger)] rounded-lg p-3">
    <div className="flex items-start gap-2">
      <AlertCircle className="w-4 h-4 text-[var(--text-danger)] flex-shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-[var(--text-danger)]">{errorTitle}</p>
        <p className="text-xs text-[var(--text-danger)] opacity-80 mt-0.5">{errorDetail}</p>
      </div>
    </div>
    {isRecoverable && (
      <Button variant="ghost" size="sm" className="mt-2 text-[var(--text-danger)] hover:bg-[var(--color-rose-100)]">
        Try again
      </Button>
    )}
  </div>
</div>
```

## 6.3 Build Status Indicator (Topbar)

```tsx
// BuildStatusBadge component
function BuildStatusBadge({ status, elapsed }: { status: BuildStatus; elapsed?: number }) {
  const configs = {
    idle:      { dot: 'bg-[var(--color-gray-400)]',    label: 'Ready',       anim: '' },
    queued:    { dot: 'bg-[var(--color-amber-500)]',   label: 'Queued...',   anim: 'animate-pulse' },
    running:   { dot: 'bg-[var(--brand-primary)]',     label: `Building...`, anim: 'animate-spin' },
    completed: { dot: 'bg-[var(--color-emerald-500)]', label: 'Built',       anim: '' },
    failed:    { dot: 'bg-[var(--color-rose-500)]',    label: 'Failed',      anim: '' },
    cancelled: { dot: 'bg-[var(--color-gray-400)]',    label: 'Cancelled',   anim: '' },
  };
  const cfg = configs[status];

  return (
    <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
      <span className={cn('w-2 h-2 rounded-full flex-shrink-0', cfg.dot, cfg.anim)} />
      <span>{cfg.label}</span>
      {status === 'running' && elapsed !== undefined && (
        <span className="text-[var(--text-tertiary)]">{formatElapsed(elapsed)}</span>
      )}
      {status === 'completed' && elapsed !== undefined && (
        <span className="text-[var(--text-tertiary)]">in {formatElapsed(elapsed)}</span>
      )}
      {status === 'failed' && (
        <button className="text-[var(--text-link)] hover:underline ml-1">View error</button>
      )}
    </div>
  );
}
```

Published state uses a globe icon instead of a dot:
```tsx
{status === 'published' && (
  <div className="flex items-center gap-1.5 text-xs text-[var(--text-success)]">
    <Globe className="w-3.5 h-3.5" />
    <span>Live</span>
  </div>
)}
```

## 6.4 Preview Frame States

Loading state (skeleton):
```tsx
<div className="flex-1 flex items-center justify-center bg-[var(--bg-canvas)] p-4">
  <div className="w-full h-full skeleton rounded-xl" />
  <p className="absolute text-sm text-[var(--text-tertiary)]">Building your website...</p>
</div>
```

Empty state (no build yet):
```tsx
<div className="flex-1 flex flex-col items-center justify-center gap-3 bg-[var(--bg-canvas)]">
  <Code2 className="w-16 h-16 text-[var(--text-tertiary)]" />
  <p className="text-base text-[var(--text-secondary)]">Your website will appear here</p>
  <p className="text-sm text-[var(--text-tertiary)]">Send a message to start building</p>
</div>
```

Live preview iframe:
```tsx
<div className="flex-1 overflow-auto flex justify-center p-4 bg-[var(--bg-canvas)]">
  {/* Viewport toggles — floating, centered above iframe */}
  <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-lg p-1 shadow-sm z-10">
    <Button variant={vp === 'mobile'  ? 'secondary' : 'ghost'} size="icon" className="h-7 w-7" onClick={() => setVp('mobile')}>
      <Smartphone className="w-4 h-4" />
    </Button>
    <Button variant={vp === 'tablet'  ? 'secondary' : 'ghost'} size="icon" className="h-7 w-7" onClick={() => setVp('tablet')}>
      <Tablet className="w-4 h-4" />
    </Button>
    <Button variant={vp === 'desktop' ? 'secondary' : 'ghost'} size="icon" className="h-7 w-7" onClick={() => setVp('desktop')}>
      <Monitor className="w-4 h-4" />
    </Button>
  </div>

  {/* iframe — width transitions between viewport sizes */}
  <iframe
    className={cn(
      'h-full border border-[var(--border-default)] rounded-xl shadow-lg bg-white',
      'transition-[width] duration-300 ease-in-out',
      vp === 'mobile'  && 'w-[390px]',
      vp === 'tablet'  && 'w-[768px]',
      vp === 'desktop' && 'w-full',
    )}
  />

  {/* Inspect mode toggle — bottom-right */}
  <button className={cn(
    'absolute bottom-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium',
    'border border-[var(--border-default)] shadow-sm transition-colors duration-150',
    inspectActive
      ? 'bg-[var(--bg-primary)] text-white border-transparent'
      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
  )}>
    <MousePointer2 className="w-3.5 h-3.5" />
    Inspect
  </button>
</div>
```

Inspect mode active: iframe cursor becomes `cursor-crosshair`. Hovered element gets a 1px `outline: 1px solid #3b82f6` overlay injected via postMessage.

---

# SECTION 7 — ANIMATION & MOTION GUIDE

## 7.1 Motion Principles

1. Motion serves communication, not aesthetics. Every animation explains a state change.
2. Fast in, slow out. UI elements appear quickly and leave deliberately.
3. Respect user preference. All animations must be gated by `prefers-reduced-motion`.

```css
/* apps/web/app/globals.css — reduced motion override */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

## 7.2 Duration Scale

| Name | Duration | Use case |
|------|----------|----------|
| instant | 0ms | Toggle switches, immediate feedback |
| fast | 100ms | Micro-interactions (button press, checkbox) |
| base | 150ms | Most UI transitions (hover states, badge changes) |
| moderate | 200ms | Page elements (card hover, dropdown open) |
| slow | 300ms | Larger elements (modal open, panel slide) |
| deliberate | 500ms | Intentional attention (success state, build complete) |

## 7.3 Easing Functions

```css
:root {
  --ease-default: cubic-bezier(0.16, 1, 0.3, 1);    /* spring-like, for all transitions */
  --ease-in:      cubic-bezier(0.4, 0, 1, 1);        /* elements leaving the screen */
  --ease-out:     cubic-bezier(0, 0, 0.2, 1);        /* elements entering the screen */
  --ease-bounce:  cubic-bezier(0.34, 1.56, 0.64, 1); /* playful — success states only */
}
```

```typescript
// apps/web/tailwind.config.ts — extend transitionTimingFunction
transitionTimingFunction: {
  'default': 'cubic-bezier(0.16, 1, 0.3, 1)',
  'in':      'cubic-bezier(0.4, 0, 1, 1)',
  'out':     'cubic-bezier(0, 0, 0.2, 1)',
  'bounce':  'cubic-bezier(0.34, 1.56, 0.64, 1)',
},
```

## 7.4 Standard Transitions

```css
/* Apply to all interactive elements */
.transition-hover {
  transition:
    background-color 150ms var(--ease-default),
    border-color     150ms var(--ease-default),
    color            150ms var(--ease-default),
    box-shadow       150ms var(--ease-default);
}
```

Sidebar nav item hover — background slides in from left:
```css
.nav-item {
  position: relative;
  overflow: hidden;
}
.nav-item::before {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--bg-secondary);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 150ms var(--ease-default);
  border-radius: inherit;
}
.nav-item:hover::before { transform: scaleX(1); }
```

Card hover (project cards):
```css
.project-card {
  transition: transform 200ms var(--ease-default), box-shadow 200ms var(--ease-default);
}
.project-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}
```

Button press:
```css
button:active { transform: scale(0.97); transition: transform 100ms var(--ease-in); }
button:not(:active) { transition: transform 100ms var(--ease-out); }
```

## 7.5 Page Transitions

Between dashboard pages using framer-motion AnimatePresence on the main content area:

```tsx
// apps/web/app/dashboard/layout.tsx
import { AnimatePresence, motion } from 'framer-motion';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.2, ease: [0, 0, 0.2, 1] } },
  exit:    { opacity: 0, y: -8, transition: { duration: 0.15, ease: [0.4, 0, 1, 1] } },
};

<AnimatePresence mode="wait">
  <motion.main key={pathname} variants={pageVariants} initial="initial" animate="animate" exit="exit">
    {children}
  </motion.main>
</AnimatePresence>
```

## 7.6 Component Entry Animations

Modal open:
```tsx
// Backdrop: opacity 0→1, duration 200ms
// Modal: scale 0.95→1, opacity 0→1, duration 150ms ease-out
const modalVariants = {
  hidden:  { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.15, ease: [0, 0, 0.2, 1] } },
  exit:    { opacity: 0, scale: 0.95, transition: { duration: 0.1, ease: [0.4, 0, 1, 1] } },
};
```

Dropdown open:
```tsx
const dropdownVariants = {
  hidden:  { opacity: 0, scale: 0.95, y: -4 },
  visible: { opacity: 1, scale: 1,    y: 0,  transition: { duration: 0.15, ease: [0, 0, 0.2, 1] } },
};
// transform-origin: top (or bottom if opens upward)
```

Toast slide in:
```css
@keyframes toast-in  { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
@keyframes toast-out { from { transform: translateX(0); opacity: 1; } to { transform: translateX(100%); opacity: 0; } }

.toast-enter { animation: toast-in  200ms var(--ease-out) forwards; }
.toast-exit  { animation: toast-out 150ms var(--ease-in)  forwards; }
```

List item stagger (dashboard project grid — initial load only):
```tsx
const containerVariants = {
  animate: { transition: { staggerChildren: 0.05 } },
};
const itemVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.2, ease: [0, 0, 0.2, 1] } },
};
// Max 6 items staggered — rest appear instantly
// Only on initial page load, not on filter/search changes
```

## 7.7 Builder-Specific Animations

Chat message appear:
```tsx
// User messages: from right
const userMessageVariants = {
  initial: { opacity: 0, x: 8 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.2, ease: [0, 0, 0.2, 1] } },
};
// Assistant messages: from left
const assistantMessageVariants = {
  initial: { opacity: 0, x: -4 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.2, ease: [0, 0, 0.2, 1] } },
};
```

Thinking indicator (3-dot pulse):
```css
@keyframes thinking-pulse {
  0%, 80%, 100% { transform: scale(0);   opacity: 0.5; }
  40%           { transform: scale(1.0); opacity: 1;   }
}
.dot-1 { animation: thinking-pulse 1.2s ease-in-out infinite 0s;   }
.dot-2 { animation: thinking-pulse 1.2s ease-in-out infinite 0.2s; }
.dot-3 { animation: thinking-pulse 1.2s ease-in-out infinite 0.4s; }
```

Build complete celebration (status badge):
```css
@keyframes build-complete {
  0%   { transform: scale(1);    }
  50%  { transform: scale(1.15); }
  100% { transform: scale(1);    }
}
.build-complete-celebrate {
  animation: build-complete 300ms var(--ease-bounce) forwards;
}
```

Tool call expand/collapse (CSS grid trick — no JS height measurement):
```css
.tool-content-wrapper {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 200ms var(--ease-default);
}
.tool-content-wrapper.open {
  grid-template-rows: 1fr;
}
.tool-content-inner { overflow: hidden; }

/* Chevron rotation */
.chevron { transition: transform 200ms var(--ease-default); }
.chevron.open { transform: rotate(180deg); }
```

Credit counter update:
```tsx
// Use react-countup or a simple CSS animation when value changes
// Color briefly flashes text-danger if credits < 10% of total
const isLow = credits < totalCredits * 0.1;
<span className={cn(
  'text-xs transition-colors duration-400',
  isLow ? 'text-[var(--text-danger)]' : 'text-[var(--text-tertiary)]'
)}>
  {credits} credits remaining
</span>
```

## 7.8 Skeleton Loading

```css
/* apps/web/app/globals.css */
@keyframes skeleton-shimmer {
  0%   { background-position: -200% 0; }
  100% { background-position:  200% 0; }
}

.skeleton {
  background: linear-gradient(
    90deg,
    var(--bg-surface-raised) 25%,
    var(--bg-surface)        50%,
    var(--bg-surface-raised) 75%
  );
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.5s ease-in-out infinite;
  border-radius: var(--radius-md);
}
```

Skeleton shapes per page:

```tsx
// Project card skeleton
<div className={cardDefault}>
  <div className="p-5 space-y-3">
    <div className="skeleton h-32 w-full rounded-lg" />  {/* thumbnail */}
    <div className="skeleton h-4 w-3/4" />               {/* title */}
    <div className="skeleton h-3 w-1/2" />               {/* date */}
  </div>
</div>

// Stat card skeleton
<div className={cardDefault}>
  <div className="p-5 flex items-start gap-4">
    <div className="skeleton w-10 h-10 rounded-lg" />    {/* icon */}
    <div className="space-y-2 flex-1">
      <div className="skeleton h-3 w-24" />              {/* label */}
      <div className="skeleton h-7 w-16" />              {/* value */}
    </div>
  </div>
</div>

// Table row skeleton
<tr className="h-14 border-b border-[var(--border-default)]">
  <td className="px-4"><div className="skeleton h-4 w-40" /></td>
  <td className="px-4"><div className="skeleton h-4 w-24" /></td>
  <td className="px-4"><div className="skeleton h-5 w-16 rounded-full" /></td>
</tr>

// Chat message skeleton
<div className="flex gap-2 px-4 py-2">
  <div className="skeleton w-6 h-6 rounded-full flex-shrink-0" />
  <div className="space-y-1.5 flex-1">
    <div className="skeleton h-3 w-full" />
    <div className="skeleton h-3 w-4/5" />
  </div>
</div>
```

Rule: skeleton must match the approximate shape of real content. Never show a single full-width block.

---

# SECTION 8 — RESPONSIVE DESIGN RULES

## 8.1 Breakpoints

Tailwind defaults — do not modify:

| Name | Width |
|------|-------|
| sm | 640px |
| md | 768px |
| lg | 1024px |
| xl | 1280px |
| 2xl | 1536px |

## 8.2 Dashboard Layout

```tsx
// Sidebar behavior
// < 768px: hidden, slide-over drawer on toggle
// 768px–1024px: w-[200px]
// > 1024px: w-[240px]

<aside className={cn(
  'fixed inset-y-0 left-0 z-50 flex flex-col bg-[var(--bg-surface)] border-r border-[var(--border-default)]',
  'transition-transform duration-300 ease-default',
  // Mobile: hidden by default, shown when open
  'md:relative md:translate-x-0',
  !sidebarOpen && '-translate-x-full md:translate-x-0',
  'w-[240px] md:w-[200px] lg:w-[240px]',
)}>
```

## 8.3 Builder Layout

```tsx
// < 768px: stacked, toggle between chat and preview
// > 768px: side-by-side split

<div className={cn(
  'flex h-screen overflow-hidden',
  'flex-col md:flex-row',
)}>
  <div className={cn(
    'flex flex-col border-[var(--border-default)]',
    'md:w-[360px] md:flex-shrink-0 md:border-r',
    // Mobile: full screen when chat tab active, hidden when preview tab active
    isMobile && activeTab === 'preview' ? 'hidden' : 'flex-1 md:flex-none',
  )}>
    <ChatPanel />
  </div>
  <div className={cn(
    'flex-1 flex flex-col',
    isMobile && activeTab === 'chat' ? 'hidden' : 'flex',
  )}>
    <PreviewFrame />
  </div>
</div>

// Mobile tab toggle (shown only on < 768px)
<div className="flex md:hidden border-b border-[var(--border-default)]">
  <button className={cn('flex-1 h-10 text-sm font-medium', activeTab === 'chat' && 'border-b-2 border-[var(--brand-primary)] text-[var(--brand-primary)]')}
    onClick={() => setActiveTab('chat')}>Chat</button>
  <button className={cn('flex-1 h-10 text-sm font-medium', activeTab === 'preview' && 'border-b-2 border-[var(--brand-primary)] text-[var(--brand-primary)]')}
    onClick={() => setActiveTab('preview')}>Preview</button>
</div>
```

## 8.4 Admin Data Tables

```tsx
// < 768px: horizontal scroll, min-width 640px
<div className="overflow-x-auto">
  <table className="min-w-[640px] w-full">
    ...
  </table>
</div>
```

## 8.5 Stat Cards

```tsx
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
```

---

# SECTION 9 — DARK MODE IMPLEMENTATION

## 9.1 Strategy

System default (`prefers-color-scheme`) with manual override toggle. Preference stored in `localStorage` as `'light' | 'dark' | 'system'`. The `.dark` class is applied to `<html>`.

```typescript
// apps/web/lib/theme.ts
type ThemePreference = 'light' | 'dark' | 'system';

export function applyTheme(preference: ThemePreference) {
  const root = document.documentElement;
  const isDark = preference === 'dark' ||
    (preference === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', isDark);
}

export function getStoredTheme(): ThemePreference {
  return (localStorage.getItem('theme') as ThemePreference) ?? 'system';
}

export function setTheme(preference: ThemePreference) {
  localStorage.setItem('theme', preference);
  applyTheme(preference);
}
```

Inline script in `<head>` to prevent flash of wrong theme:
```html
<!-- apps/web/app/layout.tsx — inside <head> -->
<script dangerouslySetInnerHTML={{ __html: `
  (function() {
    var p = localStorage.getItem('theme') || 'system';
    var d = p === 'dark' || (p === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (d) document.documentElement.classList.add('dark');
  })();
` }} />
```

## 9.2 Color Token Behavior in Dark Mode

| Token | Light | Dark |
|-------|-------|------|
| --bg-canvas | gray-50 (#f9fafb) | gray-950 (#030712) |
| --bg-surface | white (#ffffff) | gray-900 (#111827) |
| --bg-surface-raised | white | gray-800 (#1f2937) |
| --text-primary | gray-900 (#111827) | gray-50 (#f9fafb) |
| --text-secondary | gray-600 (#4b5563) | gray-400 (#9ca3af) |
| --border-default | gray-200 (#e5e7eb) | gray-800 (#1f2937) |
| --brand-primary | violet-600 (#7c3aed) | violet-400 (#a78bfa) |

## 9.3 The One Rule

Never hardcode a hex color value in any component. Always use a CSS custom property (semantic token) or a Tailwind class that maps to one.

```tsx
// ✗ WRONG
<div style={{ backgroundColor: '#7c3aed' }}>

// ✗ WRONG
<div className="bg-violet-600">

// ✓ CORRECT
<div className="bg-[var(--bg-primary)]">

// ✓ CORRECT (if mapped in tailwind.config.ts)
<div className="bg-brand">
```

---

# SECTION 10 — DESIGN DO'S AND DON'TS

## Spacing

DO:
- Use Tailwind spacing units (multiples of 4px) everywhere
- Give content room to breathe — minimum `p-4` (16px) inside any container
- Use consistent `gap` values within the same list/grid

DON'T:
- Never use arbitrary pixel values (`style={{ padding: '13px' }}`)
- Never use `margin-top` on the first child or `margin-bottom` on the last child — use `gap`
- Never mix px and rem units

## Color

DO:
- Use semantic tokens for all color decisions
- Ensure minimum 4.5:1 contrast ratio for body text
- Use brand violet sparingly — primarily for the primary action and active states

DON'T:
- Never use more than 2 accent colors in a single component
- Never use red for anything other than errors/destructive actions
- Never use green for anything other than success states
- Never use the gradient as a background (only for text clip or subtle border accents)

## Typography

DO:
- Establish clear hierarchy with maximum 3 text sizes per page section
- Use `text-secondary` for descriptions and supporting information

DON'T:
- Never use more than 2 font weights in a single card
- Never use all-caps for anything other than table headers and navigation group labels
- Never use font-size smaller than 12px (`text-xs`) in any component

## Animation

DO:
- Every animation must have a `prefers-reduced-motion` fallback that removes motion
- Use CSS transitions for simple hover/focus states
- Use framer-motion only for complex sequences (modal open, page transitions, stagger)

DON'T:
- Never animate on scroll (no scroll-triggered animations)
- Never loop an animation in the background unless it serves as a status indicator
- Never use bounce or spring animations on functional UI elements (only on celebrations)

---

# QUICK REFERENCE CARD

Pin this during implementation.

## 6 Most Used Color Tokens

| Token | Light Value | Dark Value |
|-------|-------------|------------|
| `--bg-canvas` | `#f9fafb` (gray-50) | `#030712` (gray-950) |
| `--bg-surface` | `#ffffff` | `#111827` (gray-900) |
| `--text-primary` | `#111827` (gray-900) | `#f9fafb` (gray-50) |
| `--text-secondary` | `#4b5563` (gray-600) | `#9ca3af` (gray-400) |
| `--brand-primary` | `#7c3aed` (violet-600) | `#a78bfa` (violet-400) |
| `--border-default` | `#e5e7eb` (gray-200) | `#1f2937` (gray-800) |

## Type Scale at a Glance

| Class | Size | Weight | Use |
|-------|------|--------|-----|
| text-xs | 12px | 500 | Badges, table headers, hints |
| text-sm | 14px | 400/500 | Body text, labels, nav items |
| text-base | 16px | 600 | Card titles |
| text-xl | 20px | 700 | Page titles |
| text-2xl | 24px | 700 | Page h1 |
| text-5xl | 48px | 800 | Hero headline (landing only) |

## 5 Most Used Spacing Values

| Value | Pixels | Use |
|-------|--------|-----|
| `gap-4` | 16px | Default section gap |
| `p-5` | 20px | Card padding |
| `p-6` | 24px | Modal padding |
| `px-4 py-2.5` | 16px/10px | Component padding md |
| `py-12` | 48px | Page section padding |

## 4 Animation Durations

| Name | Duration | Use |
|------|----------|-----|
| fast | 100ms | Button press, checkbox |
| base | 150ms | Hover states, badge changes |
| moderate | 200ms | Card hover, dropdown open |
| slow | 300ms | Modal open, panel slide |

## Border Radius Scale

| Token | Value | Use |
|-------|-------|-----|
| `--radius-sm` | 4px | Badges, tags |
| `--radius-md` | 8px | Buttons, inputs |
| `--radius-lg` | 12px | Modals, panels |
| `--radius-xl` | 16px | Dashboard cards |
| `--radius-2xl` | 24px | Hero elements |
| `--radius-full` | 9999px | Pills, avatars |
