# Admin Landing Editor — Implementation Plan
## Module: 1.2.8 — AdminLandingEditor
## Sprint: Sprint 2
## File: apps/web/app/admin/landing/page.tsx
## Created: 2026-03-23

---

## 1. Overview

The `/admin/landing` page is the admin-side editor for the public landing page. It manages `LandingSection`, `LandingContent`, and `LandingItem` records in the DB. The public-facing render is deferred to Sprint 6 (Module 1.6.6 — LandingPage).

This document covers:
- Full stitch design analysis (all 15 designs)
- Gap analysis: stitch vs spec vs DB vs API
- Layout decision and component plan
- Sprint 2 scope vs future sprint scope
- Quick-reference summary table

---

## 2. Stitch Design Analysis

### 2.1 Base Layout Designs (3 designs)

#### admin_landing_editor_production_grade_builder
The primary base layout. Full-page grid:
- **Left sidebar** (`col-span-3`): Sections list with drag handles + "Add Section" button + AI Generator card
- **Main editor** (`col-span-9`): Split into `col-span-8` content panel + `col-span-4` right sidebar panels
- Top bar: "Landing Page Builder" title + "Preview" button + "Save Changes" button
- Section list items: drag handle icon + section name + enabled/disabled toggle + active highlight

#### admin_landing_editor_extended
Variant of the base layout. Same grid structure. Shows:
- Section list with 7 sections (Hero, Features, Pricing, Testimonials, FAQ, CTA, Stats)
- Active section highlighted in left sidebar
- Content editor in main panel with field inputs
- Right sidebar showing Media Assets panel

#### admin_landing_editor_enhanced_styling
Another variant. Same grid. Emphasizes:
- Gradient/styled left sidebar
- Section type icons in sidebar list
- Right sidebar with Typography panel open

**Layout conclusion**: All 3 base designs use the same `grid-cols-12` layout with `col-span-3` left sidebar + `col-span-9` main area. The right sidebar panels are contextual overlays within the main area.

---

### 2.2 Section Editor Designs (7 designs)

#### admin_builder_hero_section_editor (implied in base designs)
Fields shown in main panel:
- Headline (Input)
- Subheadline (Textarea)
- Primary CTA Label (Input)
- CTA Link (Input)

#### admin_builder_features_section_editor
Main panel fields:
- Section Headline (Input)
- Section Subheadline (Textarea)
- Feature items list (repeatable):
  - Icon placeholder (Input, e.g. "Zap")
  - Title (Input)
  - Description (Textarea)
- "Add Feature" button
- Each item has drag handle + delete button

#### admin_builder_pricing_section_editor
Main panel fields:
- Section Headline (Input)
- Section Subheadline (Textarea)
- Pricing plan items (repeatable):
  - Plan Name (Input)
  - Price (Input)
  - Period (Input, e.g. "/month")
  - Features list (Textarea or dynamic list)
  - CTA Button Text (Input)
- "Add Plan" button

#### admin_builder_testimonials_section_editor
Main panel fields:
- Section Headline (Input)
- Testimonial items (repeatable):
  - Reviewer Name (Input)
  - Role/Title (Input)
  - Reviewer Image URL (Input) — NOTE: actual upload is Sprint 5
  - Review Text (Textarea)
- "Add Testimonial" button

#### admin_builder_faq_section_editor
Main panel fields:
- Section Headline (Input)
- FAQ items (repeatable):
  - Question (Input)
  - Answer (Textarea)
- "Add FAQ" button

#### admin_builder_cta_section_editor
Main panel fields:
- Headline (Input)
- Subheadline (Textarea)
- CTA Button Text (Input)
- CTA Link (Input)

#### admin_builder_stats_section_editor
Main panel fields:
- Section Headline (Input)
- Stat items (repeatable):
  - Value (Input, e.g. "10,000+")
  - Label (Input, e.g. "Active Users")
- "Add Stat" button

---

### 2.3 Right Sidebar Panel Designs (6 designs — ALL future sprint)

#### admin_builder_media_library_modal
- Asset grid with search
- Upload button
- Select/replace image
- **Sprint**: Sprint 5 (requires R2 upload endpoint for landing sections)

#### admin_builder_image_upload_flow
- Drag-drop upload zone
- Upload progress bar
- Asset preview
- **Sprint**: Sprint 5

#### admin_builder_preview_mode_overlay
- Desktop/tablet/mobile toggle
- Browser chrome mockup
- Full-page preview iframe
- **Sprint**: Sprint 6

#### admin_landing_editor_enhanced_styling (right sidebar panels)
Typography panel:
- Font size slider
- Line height slider
- Letter spacing slider
- Font weight select
- Text align buttons
**Sprint**: Sprint 5

Background Settings panel:
- Overlay opacity slider
- Theme color picker
- Extended colors
- Spacing controls
- Borders/effects
**Sprint**: Sprint 5

Button Settings panel:
- BG color picker
- Text color picker
- Border radius slider
- Padding controls
**Sprint**: Sprint 5

Animation Effects panel:
- Text animation select
- Image animation select
- Section animation select
**Sprint**: Sprint 5

Section Options panel (context-specific):
- FAQ: accordion layout toggle
- Stats: columns count select
**Sprint**: Sprint 5

---

### 2.4 Modal Designs (3 designs — ALL future sprint)

#### admin_builder_add_section_modal
- Grid of section type cards: Hero, Features, Pricing, Testimonials, FAQ, Stats
- Each card shows variant count (e.g. "3 variants")
- Select → adds section to list
- **Sprint**: Sprint 3

#### admin_builder_ai_copy_generator_panel
- Product context textarea
- Brand voice selector (Professional, Casual, Playful, etc.)
- "Generate" button
- Suggested headlines list (selectable)
- **Sprint**: R&D

#### admin_builder_confirmation_modals
Two modals shown:
1. "Discard Changes" — warning modal with Cancel/Discard buttons
2. "Save Progress" — confirmation modal with Cancel/Save buttons
**Sprint**: Sprint 3

---

## 3. Gap Analysis

### 3.1 What's in DB/API (Sprint 2 — fully covered)

| Feature | DB Model | API Endpoint | Status |
|---------|----------|--------------|--------|
| Section list with sortOrder | `LandingSection.sortOrder` | `GET /admin/landing/sections` | ✅ Ready |
| Section enable/disable | `LandingSection.isEnabled` | `PUT /admin/landing/sections/:id` | ✅ Ready |
| Section drag-to-reorder | `LandingSection.sortOrder` | `PUT /admin/landing/sections/:id` | ✅ Ready |
| Hero content fields | `LandingContent` (sectionId+locale+field+value) | `PUT /admin/landing/sections/:id/content` | ✅ Ready |
| Features content fields | `LandingContent` | `PUT /admin/landing/sections/:id/content` | ✅ Ready |
| Pricing content fields | `LandingContent` | `PUT /admin/landing/sections/:id/content` | ✅ Ready |
| Testimonials content fields | `LandingContent` | `PUT /admin/landing/sections/:id/content` | ✅ Ready |
| FAQ content fields | `LandingContent` | `PUT /admin/landing/sections/:id/content` | ✅ Ready |
| CTA content fields | `LandingContent` | `PUT /admin/landing/sections/:id/content` | ✅ Ready |
| Stats content fields | `LandingContent` | `PUT /admin/landing/sections/:id/content` | ✅ Ready |
| Feature items (icon, title, desc) | `LandingItem.data` (JSON) | `POST/PUT/DELETE /admin/landing/sections/:id/items/:itemKey` | ✅ Ready |
| Testimonial items | `LandingItem.data` (JSON) | `POST/PUT/DELETE /admin/landing/sections/:id/items/:itemKey` | ✅ Ready |
| FAQ items | `LandingItem.data` (JSON) | `POST/PUT/DELETE /admin/landing/sections/:id/items/:itemKey` | ✅ Ready |
| Stats items | `LandingItem.data` (JSON) | `POST/PUT/DELETE /admin/landing/sections/:id/items/:itemKey` | ✅ Ready |
| Pricing plan items | `LandingItem.data` (JSON) | `POST/PUT/DELETE /admin/landing/sections/:id/items/:itemKey` | ✅ Ready |
| Item enable/disable | `LandingItem.isEnabled` | `PUT /admin/landing/sections/:id/items/:itemKey` | ✅ Ready |
| Item drag-to-reorder | `LandingItem.sortOrder` | `PUT /admin/landing/sections/:id/items/:itemKey` | ✅ Ready |
| Create section | `LandingSection` | `POST /admin/landing/sections` | ✅ Ready |
| Delete section | `LandingSection` | `DELETE /admin/landing/sections/:id` | ✅ Ready |

### 3.2 What's in Stitch but NOT in DB/API (future sprint)

| Feature | Stitch Design | Sprint | Reason |
|---------|---------------|--------|--------|
| Image/media upload per section | admin_builder_image_upload_flow | Sprint 5 | No R2 upload endpoint for landing sections |
| Media library modal | admin_builder_media_library_modal | Sprint 5 | No R2 asset management |
| Typography settings | admin_landing_editor_enhanced_styling | Sprint 5 | Not in DB schema |
| Background settings | admin_landing_editor_enhanced_styling | Sprint 5 | Not in DB schema |
| Button styling | admin_landing_editor_enhanced_styling | Sprint 5 | Not in DB schema |
| Animation effects | admin_landing_editor_enhanced_styling | Sprint 5 | Not in DB schema |
| Section options (FAQ accordion, Stats columns) | admin_landing_editor_enhanced_styling | Sprint 5 | Not in DB schema |
| Add Section modal (with variants) | admin_builder_add_section_modal | Sprint 3 | Variant system not in DB |
| AI Copy Generator | admin_builder_ai_copy_generator_panel | R&D | No AI endpoint |
| Discard/Save confirmation modals | admin_builder_confirmation_modals | Sprint 3 | UX polish |
| Preview mode overlay | admin_builder_preview_mode_overlay | Sprint 6 | Public landing page not built yet |
| Section variant selection | admin_builder_add_section_modal | Sprint 3 | Not in DB |

### 3.3 What's in DOC14 Spec but NOT in Stitch

| Feature | DOC14 Spec | Stitch | Note |
|---------|------------|--------|------|
| Locale switcher (per section) | ✅ Specified | ❌ Not shown | DB supports it (locale field on LandingContent/LandingItem). Show in Sprint 2 as a simple "en" default — locale selector is Sprint 3 |
| "Preview landing page" button | ✅ Specified | ❌ Not shown | Simple external link to `/` — include in Sprint 2 |
| Edit Section Dialog (modal) | ✅ Specified | ❌ Not shown (inline in stitch) | DOC14 uses modal pattern; stitch uses inline panel. Use inline panel (stitch wins) |
| Edit Items Dialog (modal) | ✅ Specified | ❌ Not shown (inline in stitch) | Same — use inline panel |
| "Run seeder" empty state message | ✅ Specified | ❌ Not shown | Include in empty state |

### 3.4 What's in DOC14 Spec but NOT in DB/API

| Feature | DOC14 Spec | DB/API | Sprint |
|---------|------------|--------|--------|
| Locale selector (active languages list) | `GET /api/v1/admin/languages` | ❌ No languages endpoint in Sprint 2 | Sprint 3 — hardcode "en" for now |
| Bulk update items endpoint | `PUT /admin/landing/sections/:id/items` (bulk) | ❌ Only individual item update exists | Use individual PUT calls per item |

---

## 4. Layout Decision

### 4.1 Chosen Layout: Tabs-Based (Admin Settings Pattern)

The stitch shows a `col-span-3` left sidebar with a sections list. However, the user instruction is to **adapt this as tab navigation**, following the admin settings page pattern (pill-style tabs).

**Rationale:**
- Admin settings page (`SettingsTabs.tsx`) is the established pattern in this codebase
- Pill-style tabs are cleaner and more consistent with the admin shell
- The stitch's left sidebar sections list maps 1:1 to tabs (Hero, Features, Pricing, etc.)
- Avoids building a custom drag-and-drop sidebar for Sprint 2

**Tab structure:**
- Each section type becomes a tab: Hero | Features | Pricing | Testimonials | FAQ | CTA | Stats
- Active tab shows the section editor (content fields + items management)
- Section enable/disable toggle shown in each tab header
- Drag-to-reorder deferred to Sprint 3 (no drag-and-drop in Sprint 2)

### 4.2 Page Layout

```
┌─────────────────────────────────────────────────────────────┐
│ Page Header: "Landing Page Editor" + "Preview" button       │
├─────────────────────────────────────────────────────────────┤
│ Pill Tab Bar: [Hero] [Features] [Pricing] [Testimonials]    │
│              [FAQ] [CTA] [Stats]                            │
├──────────────────────────────────┬──────────────────────────┤
│ col-span-8: Content Editor       │ col-span-4: Right Sidebar│
│ - Section enable/disable toggle  │ - Media Assets (Sprint 5)│
│ - Content fields (Sprint 2)      │ - Typography (Sprint 5)  │
│ - Items management (Sprint 2)    │ - Background (Sprint 5)  │
│                                  │ - Button Style (Sprint 5)│
│                                  │ - Animation (Sprint 5)   │
│                                  │ - Section Options (Spr5) │
└──────────────────────────────────┴──────────────────────────┘
```

### 4.3 Right Sidebar

All right sidebar panels are shown **disabled with sprint badges** (Sprint 5), following the same `DisabledField` pattern used in `SettingsTabs.tsx`. This matches the stitch visually while being honest about what's implemented.

---

## 5. Sprint 2 Implementation Scope

### 5.1 What to Build (Sprint 2)

**Page structure:**
- Pill-style tab bar (one tab per section type, loaded from API)
- Loading skeleton (7 skeleton tabs + skeleton content)
- Empty state (if no sections in DB)
- "Preview landing page" button (opens `/` in new tab)

**Per-tab content editor (col-span-8):**
- Section enable/disable toggle (wired to `PUT /admin/landing/sections/:id`)
- Content fields per section type (wired to `PUT /admin/landing/sections/:id/content`)
- Items management for sections with items (Features, Pricing, Testimonials, FAQ, Stats)
  - List of existing items with edit/delete
  - "Add item" button → inline form
  - Individual item save (PUT) and delete (DELETE)
- Save button per content field (on blur or explicit save)

**Content fields per section (Sprint 2 — locale hardcoded to "en"):**
- Hero: `headline`, `subheadline`, `primary_cta_label`, `cta_link`
- Features: `headline`, `subheadline` + items (icon, title, description)
- Pricing: `headline`, `subheadline` + items (plan_name, price, period, features_list, cta_button_text)
- Testimonials: `headline` + items (reviewer_name, role, reviewer_image_url, review_text)
- FAQ: `headline` + items (question, answer)
- CTA: `headline`, `subheadline`, `cta_button_text`, `cta_link`
- Stats: `headline` + items (value, label)

**Right sidebar (col-span-4) — all disabled with sprint badges:**
- Media Assets card → Sprint 5 badge
- Typography card → Sprint 5 badge
- Background Settings card → Sprint 5 badge
- Button Settings card → Sprint 5 badge
- Animation Effects card → Sprint 5 badge
- Section Options card → Sprint 5 badge

### 5.2 What NOT to Build (future sprint)

| Feature | Sprint |
|---------|--------|
| Drag-to-reorder sections | Sprint 3 |
| Add Section modal (with variants) | Sprint 3 |
| Discard/Save confirmation modals | Sprint 3 |
| Locale switcher | Sprint 3 |
| Media upload / R2 integration | Sprint 5 |
| Typography settings | Sprint 5 |
| Background settings | Sprint 5 |
| Button styling | Sprint 5 |
| Animation effects | Sprint 5 |
| Section options (accordion, columns) | Sprint 5 |
| Preview mode overlay | Sprint 6 |
| AI Copy Generator | R&D |

---

## 6. Component Plan

### 6.1 File: `apps/web/app/admin/landing/page.tsx`

Full rewrite. Structure:
```
AdminLandingPage (default export)
  ├── fetchSections() — GET /admin/landing/sections
  ├── Tab bar (pill-style, one per section)
  ├── [Active Tab Panel]
  │   ├── SectionHeader (title + enable/disable toggle)
  │   ├── ContentEditor (content fields for this section type)
  │   └── ItemsEditor (for sections with items)
  └── RightSidebar (all disabled with sprint badges)
```

### 6.2 Helper Components (inline in page.tsx — no separate files needed)

- `SprintBadge` — same pattern as SettingsTabs.tsx
- `DisabledPanel` — card wrapper with sprint badge overlay
- `ContentField` — label + input/textarea (controlled, no auto-save)
- `ItemRow` — single item with fields + save/delete buttons
- `AddItemForm` — inline form for new item

### 6.3 SECTION_CONFIG map (critical — drives all render logic)

```typescript
const SECTION_CONFIG: Record<string, {
  label: string;
  icon: string;
  contentFields: Array<{ key: string; label: string; type: 'input' | 'textarea' }>;
  hasItems: boolean;
  itemFields: Array<{ key: string; label: string; type: 'input' | 'textarea' | 'features-list' }>;
}> = {
  hero: {
    label: 'Hero',
    icon: 'hero',
    contentFields: [
      { key: 'headline', label: 'Headline', type: 'input' },
      { key: 'subheadline', label: 'Subheadline', type: 'textarea' },
      { key: 'primary_cta_label', label: 'Primary CTA Label', type: 'input' },
      { key: 'cta_link', label: 'CTA Link', type: 'input' },
    ],
    hasItems: false,
    itemFields: [],
  },
  features: { ... },
  pricing: { ... }, // features field uses 'features-list' type → string[] JSON array
  testimonials: { ... },
  faq: { ... },
  cta: { ... },
  stats: { ... },
};
```

This map is the single source of truth. All rendering, saving, and item management derives from it. No `if section.type === 'hero'` chains anywhere.

### 6.4 Save state tracking

```typescript
const [isSaving, setIsSaving] = useState<Record<number, boolean>>({});
// keyed by section.id — shows spinner on Save button for that section only
```

### 6.5 Token path
```typescript
const token = (session as any)?.user?.accessToken; // NOT session?.accessToken
```

---

## 7. API Call Map

| Action | Method | Endpoint | Body |
|--------|--------|----------|------|
| Load all sections | GET | `/api/v1/admin/landing/sections` | — |
| Toggle section on/off | PUT | `/api/v1/admin/landing/sections/:id` | `{ isEnabled }` |
| Save content field | PUT | `/api/v1/admin/landing/sections/:id/content` | `{ locale: "en", field, value }` |
| Add item | POST | `/api/v1/admin/landing/sections/:id/items` | `{ locale: "en", itemKey: uuid, data: {...}, sortOrder }` |
| Update item | PUT | `/api/v1/admin/landing/sections/:id/items/:itemKey` | `{ data: {...} }` |
| Delete item | DELETE | `/api/v1/admin/landing/sections/:id/items/:itemKey` | — |

---

## 8. Quick Reference Summary Table

| # | Feature | In Stitch | In DOC14 | In DB | In API | Sprint 2 | Sprint |
|---|---------|-----------|----------|-------|--------|----------|--------|
| 1 | Section list (tabs) | ✅ | ✅ | ✅ | ✅ | ✅ BUILD | Sprint 2 |
| 2 | Section enable/disable toggle | ✅ | ✅ | ✅ | ✅ | ✅ BUILD | Sprint 2 |
| 3 | Hero content fields | ✅ | ✅ | ✅ | ✅ | ✅ BUILD | Sprint 2 |
| 4 | Features content + items | ✅ | ✅ | ✅ | ✅ | ✅ BUILD | Sprint 2 |
| 5 | Pricing content + items | ✅ | ✅ | ✅ | ✅ | ✅ BUILD | Sprint 2 |
| 6 | Testimonials content + items | ✅ | ✅ | ✅ | ✅ | ✅ BUILD | Sprint 2 |
| 7 | FAQ content + items | ✅ | ✅ | ✅ | ✅ | ✅ BUILD | Sprint 2 |
| 8 | CTA content fields | ✅ | ✅ | ✅ | ✅ | ✅ BUILD | Sprint 2 |
| 9 | Stats content + items | ✅ | ✅ | ✅ | ✅ | ✅ BUILD | Sprint 2 |
| 10 | Item add/edit/delete | ✅ | ✅ | ✅ | ✅ | ✅ BUILD | Sprint 2 |
| 11 | Item enable/disable | ✅ | ✅ | ✅ | ✅ | ✅ BUILD | Sprint 2 |
| 12 | "Preview landing page" button | ❌ | ✅ | — | — | ✅ BUILD | Sprint 2 |
| 13 | Right sidebar (disabled panels) | ✅ | ❌ | ❌ | ❌ | ✅ SHOW DISABLED | Sprint 2 |
| 14 | Drag-to-reorder sections | ✅ | ✅ | ✅ | ✅ | ❌ SKIP | Sprint 3 |
| 15 | Add Section modal | ✅ | ❌ | ✅ | ✅ | ❌ SKIP | Sprint 3 |
| 16 | Discard/Save confirmation modals | ✅ | ❌ | — | — | ❌ SKIP | Sprint 3 |
| 17 | Locale switcher | ❌ | ✅ | ✅ | — | ❌ SKIP (hardcode "en") | Sprint 3 |
| 18 | Media Assets upload | ✅ | ❌ | ❌ | ❌ | ❌ SHOW DISABLED | Sprint 5 |
| 19 | Typography settings | ✅ | ❌ | ❌ | ❌ | ❌ SHOW DISABLED | Sprint 5 |
| 20 | Background settings | ✅ | ❌ | ❌ | ❌ | ❌ SHOW DISABLED | Sprint 5 |
| 21 | Button styling | ✅ | ❌ | ❌ | ❌ | ❌ SHOW DISABLED | Sprint 5 |
| 22 | Animation effects | ✅ | ❌ | ❌ | ❌ | ❌ SHOW DISABLED | Sprint 5 |
| 23 | Section options (accordion/cols) | ✅ | ❌ | ❌ | ❌ | ❌ SHOW DISABLED | Sprint 5 |
| 24 | Preview mode overlay | ✅ | ❌ | — | — | ❌ SKIP | Sprint 6 |
| 25 | AI Copy Generator | ✅ | ❌ | — | — | ❌ SKIP | R&D |

---

## 9. Notes & Decisions

1. **itemKey format**: Use `crypto.randomUUID()` on the frontend when creating new items. The DB schema uses `@db.Char(36)` for itemKey — UUID fits perfectly.

2. **Locale**: Hardcode `"en"` for all Sprint 2 API calls. The locale switcher (Sprint 3) will use `GET /api/v1/admin/languages` which doesn't exist yet.

3. **Content field save strategy**: ~~Save on blur~~ → **Per-section Save button**. Each tab has one "Save section" button that batches all content field changes for that section into a single `PUT /sections/:id/content` call per field. This avoids race conditions from multiple simultaneous blur-triggered calls and gives users clear control. Track `isSaving` boolean per section to show a spinner on the button.

4. **Items save strategy**: Items have an explicit "Save" button per item (not auto-save on blur) because items have multiple fields that need to be saved together atomically.

5. **Pricing items**: ~~`features_list` as comma-separated string~~ → **JSON array**. Store as `LandingItem.data.features` = `string[]` (e.g. `["Feature A", "Feature B"]`). The UI renders a dynamic list of inputs, one per feature. The public landing page (Sprint 6) iterates the array directly. This avoids parsing bugs, ordering issues, and localization nightmares with comma-separated strings.

6. **Right sidebar**: Show all 6 panels as collapsed/disabled cards with sprint badges. Don't show them as fully expanded — just show the card header with the badge. This keeps the UI clean.

7. **Section type detection**: The `SECTION_CONFIG` map (see §6.3) drives all field rendering. If an unknown section type is returned from the API, fall back to a generic key-value display. No `if section.type === 'hero'` chains anywhere in the component.

8. **Empty state**: If `sections.length === 0`, show: "No sections found. Run the database seeder to create default sections." (per DOC14 spec).

9. **accessToken path**: Always use `(session as any)?.user?.accessToken` — NOT `session?.accessToken`.

10. **No new files**: Everything goes in `apps/web/app/admin/landing/page.tsx`. No separate component files needed for Sprint 2.

---

## 10. Post-Implementation Doc Updates Required

After implementation:
- `docs/DOC12_MODULE_TRACKER.md` — update Module 1.2.8 status to COMPLETE
- `docs/DOC14_PAGE_CONTENT.md` — mark admin landing page as ✅ COMPLETE (Sprint 2)
- `.kiro/specs/sprint-2/tasks.md` — mark T-11 (or relevant task) as complete
- `docs/temp/SPRINT2_COMPLETE_SUMMARY.md` — add AdminLandingEditor to completed list
