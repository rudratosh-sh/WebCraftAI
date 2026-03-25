# Document 14: Page Content & UI Sections Map
## Version: 1.0
## Total pages: 40
## Based on: DOC1, DOC8, DOC11, DOC12, DOC13
## Rule: Every page maps to a file in DOC11. Every component maps to DOC11. Every layout pattern is defined in DOC13 Section 5.

---

# GROUP 1 — AUTH PAGES

---

--- PAGE: Login
Route: /login
File: apps/web/app/(auth)/login/page.tsx
Module: 1.1.5 — NextAuthSetup
Sprint: Sprint 1
Layout: Auth Card (centered card, no sidebar, no nav — DOC13 §5 auth group layout)
Auth: Public
Stitch: login_page/ + login_session_expired/ (session expired state)
---

PURPOSE: Authenticate an existing user with email and password, or via Google OAuth.

NAVIGATION:
  Breadcrumb: none
  Back link: none
  Page tabs: none

---

SECTION: Auth Card Container
Position: centered (full viewport, flex items-center justify-center, bg-canvas)
Component(s): Card (flat elevation)
Content:
  - App logo (32px, centered above card)
  - Card heading: "Welcome back" (text-2xl font-bold text-primary, centered)
  - Card subheading: "Sign in to your account to continue" (text-sm text-secondary, centered)
Data source: none (static)
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Login Form
Position: scrollable (inside card, p-6)
Component(s): Input, Button
Content:
  - Session expired banner (conditional, shown when URL has `?expired=true`):
    - Amber info banner (bg-amber-50 dark:bg-amber-950/20, border-amber-200, rounded-lg, p-3, mb-4)
    - AlertCircle icon (text-warning, 16px) + "Your session has expired. Please sign in again." (text-sm text-warning)
  - Label: "Email address" — Input type=email, placeholder="you@example.com", autocomplete=email
  - Label: "Password" — Input type=password, placeholder="••••••••", autocomplete=current-password
  - Link: "Forgot password?" — text-xs text-link, right-aligned below password field, routes to /forgot-password
  - Error message area: inline below form, text-sm text-danger (e.g. "Invalid email or password")
Data source: POST /api/v1/auth/login
Actions:
  - Primary: "Sign in" button (full-width, variant=primary, size=lg) — submits form, redirects to /dashboard on success
  - Loading state: button shows spinner, label changes to "Signing in..."
Empty state: n/a
Loading state: "Sign in" button shows 16px animated ring, disabled

---

SECTION: OAuth Divider
Position: scrollable (inside card, below form)
Component(s): Separator
Content:
  - Horizontal rule with centered label: "or continue with" (text-xs text-tertiary)
Data source: none
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Google OAuth Button
Position: scrollable (inside card, below divider)
Component(s): Button (secondary variant)
Content:
  - Google logo SVG (16px) + label: "Continue with Google"
Data source: NextAuth Google provider
Actions:
  - "Continue with Google" — triggers NextAuth signIn('google'), redirects to /dashboard on success
Empty state: n/a
Loading state: button shows spinner

---

SECTION: Register Link
Position: bottom of card
Component(s): none (plain text + link)
Content:
  - "Don't have an account? " + link "Create one" (text-link) → routes to /register
Data source: none
Actions: Link routes to /register
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE:
No difference — this page is always the same. If user arrives via referral link, the referral code is stored in a cookie before redirect to /register.

RESPONSIVE BEHAVIOR:
Card is full-width on mobile (no rounded corners, no shadow, fills viewport). On tablet and desktop: max-w-[400px] centered card with shadow-md and rounded-xl.

---

--- PAGE: Register
Route: /register
File: apps/web/app/(auth)/register/page.tsx
Module: 1.1.5 — NextAuthSetup
Sprint: Sprint 1
Layout: Auth Card (centered card, no sidebar, no nav)
Auth: Public
Stitch: register_page/
---

PURPOSE: Create a new user account with email and password, optionally with a referral code.

NAVIGATION:
  Breadcrumb: none
  Back link: none
  Page tabs: none

---

SECTION: Auth Card Container
Position: centered (full viewport)
Component(s): Card (flat elevation)
Content:
  - App logo (32px, centered above card)
  - Card heading: "Create your account" (text-2xl font-bold, centered)
  - Card subheading: "Start building AI-powered websites today" (text-sm text-secondary, centered)
Data source: none
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Registration Form
Position: scrollable (inside card, p-6)
Component(s): Input, Button
Content:
  - Label: "Full name" — Input type=text, placeholder="Alex Johnson", autocomplete=name
  - Label: "Email address" — Input type=email, placeholder="you@example.com", autocomplete=email
  - Label: "Password" — Input type=password, placeholder="Min. 8 characters", autocomplete=new-password
    - Helper text: "Must be at least 8 characters"
  - Label: "Referral code" (optional, no asterisk) — Input type=text, placeholder="Enter code if you have one"
    - Helper text: "Leave blank if you don't have one"
  - Error messages: inline per field (e.g. "This email is already registered", "Password must be at least 8 characters")
Data source: POST /api/v1/auth/register
Actions:
  - Primary: "Create account" button (full-width, variant=primary, size=lg) — submits form, redirects to /verify-email on success
  - Loading state: button shows spinner, label "Creating account..."
Empty state: n/a
Loading state: button spinner

---

SECTION: OAuth Divider + Google Button
Position: scrollable (inside card, below form)
Component(s): Separator, Button (secondary)
Content:
  - Separator with label: "or continue with"
  - "Continue with Google" button (full-width, secondary variant, Google logo SVG)
Data source: NextAuth Google provider
Actions: "Continue with Google" — triggers NextAuth signIn('google')
Empty state: n/a
Loading state: button spinner

---

SECTION: Login Link
Position: bottom of card
Component(s): none
Content:
  - "Already have an account? " + link "Sign in" → /login
Data source: none
Actions: routes to /login
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE:
If a referral code is present in the URL query string (?ref=CODE), the referral code field is pre-filled and read-only. A small info badge appears: "You were referred by a friend — you may receive a bonus."

RESPONSIVE BEHAVIOR:
Same as /login — full-width card on mobile, max-w-[400px] centered on desktop.

---

--- PAGE: Forgot Password
Route: /forgot-password
File: apps/web/app/(auth)/forgot-password/page.tsx
Module: 1.2.1 — EmailVerification
Sprint: Sprint 2
Layout: Auth Card (centered card, no sidebar, no nav)
Auth: Public
Stitch: forgot_password_page/ + forgot_password_success/ (success state)
---

PURPOSE: Allow a user to request a password reset email by entering their email address.

NAVIGATION:
  Breadcrumb: none
  Back link: "← Back to sign in" (text-sm text-link, above card heading) → /login
  Page tabs: none

---

SECTION: Auth Card Container
Position: centered
Component(s): Card (flat elevation)
Content:
  - Icon: LockKeyhole (32px, text-brand, centered above heading)
  - Card heading: "Reset your password" (text-2xl font-bold, centered)
  - Card subheading: "Enter your email and we'll send you a reset link" (text-sm text-secondary, centered)
Data source: none
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Forgot Password Form
Position: scrollable (inside card, p-6)
Component(s): Input, Button
Content:
  - Label: "Email address" — Input type=email, placeholder="you@example.com"
Data source: POST /api/v1/auth/forgot-password
Actions:
  - Primary: "Send reset link" (full-width, variant=primary, size=lg)
  - Loading state: spinner, label "Sending..."
Empty state: n/a
Loading state: button spinner

---

SECTION: Success State
Position: replaces form after submission
Component(s): none (inline content)
Content:
  - Icon: MailCheck (48px, text-success, centered)
  - Heading: "Check your inbox" (text-xl font-bold, centered)
  - Body: "We've sent a password reset link to [email]. It expires in 1 hour." (text-sm text-secondary, centered)
  - Link: "Didn't receive it? Resend" (text-sm text-link, centered)
  - Note: "Always returns success — never reveals if email exists in system"
Data source: POST /api/v1/auth/forgot-password (always 200)
Actions: "Resend" re-submits the form
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR: Same as /login.

---

--- PAGE: Reset Password
Route: /reset-password
File: apps/web/app/(auth)/reset-password/page.tsx
Module: 1.2.1 — EmailVerification
Sprint: Sprint 2
Layout: Auth Card (centered card, no sidebar, no nav)
Auth: Public (token in URL query string)
Stitch: reset_password_page/ + reset_password_invalid_token/ + reset_password_success/
---

PURPOSE: Allow a user to set a new password using the signed token from their reset email.

NAVIGATION:
  Breadcrumb: none
  Back link: "← Back to sign in" → /login
  Page tabs: none

---

SECTION: Auth Card Container
Position: centered
Component(s): Card (flat elevation)
Content:
  - Icon: LockKeyhole (32px, text-brand, centered)
  - Card heading: "Set a new password" (text-2xl font-bold, centered)
  - Card subheading: "Choose a strong password for your account" (text-sm text-secondary, centered)
Data source: URL query params: ?token=...&email=...
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Reset Password Form
Position: scrollable (inside card, p-6)
Component(s): Input, Button
Content:
  - Label: "New password" — Input type=password, placeholder="Min. 8 characters", autocomplete=new-password
    - Helper text: "Must be at least 8 characters"
  - Label: "Confirm new password" — Input type=password, placeholder="Repeat your password"
  - Error: "Passwords do not match" (inline, text-danger)
  - Error: "This reset link has expired. Request a new one." (shown when token is invalid/expired)
Data source: POST /api/v1/auth/reset-password (body: { token, email, password, passwordConfirmation })
Actions:
  - Primary: "Update password" (full-width, variant=primary, size=lg)
  - Loading state: spinner, label "Updating..."
Empty state: n/a
Loading state: button spinner

---

SECTION: Success State
Position: replaces form after success
Component(s): none
Content:
  - Icon: CheckCircle (48px, text-success, centered)
  - Heading: "Password updated" (text-xl font-bold, centered)
  - Body: "Your password has been changed. You can now sign in." (text-sm text-secondary, centered)
  - Button: "Sign in" (variant=primary, routes to /login)
Data source: n/a
Actions: "Sign in" → /login
Empty state: n/a
Loading state: n/a

---

SECTION: Invalid Token State
Position: replaces form when token is invalid
Component(s): none
Content:
  - Icon: AlertCircle (48px, text-danger, centered)
  - Heading: "Link expired or invalid" (text-xl font-bold, centered)
  - Body: "This password reset link has expired or already been used." (text-sm text-secondary, centered)
  - Button: "Request a new link" (variant=primary, routes to /forgot-password)
Data source: error response from POST /api/v1/auth/reset-password
Actions: "Request a new link" → /forgot-password
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR: Same as /login.

---

--- PAGE: Verify Email
Route: /verify-email
File: apps/web/app/(auth)/verify-email/page.tsx
Module: 1.2.1 — EmailVerification
Sprint: Sprint 2
Layout: Auth Card (centered card, no sidebar, no nav)
Auth: Public (token in URL query string)
Stitch: verify_email_page/ + verify_email_success/ + verify_email_error/
---

PURPOSE: Confirm a user's email address using the signed token from their verification email.

NAVIGATION:
  Breadcrumb: none
  Back link: none
  Page tabs: none

---

SECTION: Verification Processing State
Position: centered (shown while token is being verified)
Component(s): none
Content:
  - Spinner (24px, text-brand, centered)
  - Text: "Verifying your email..." (text-sm text-secondary, centered)
Data source: POST /api/v1/auth/verify-email (token + email from URL params)
Actions: none (auto-submits on page load)
Empty state: n/a
Loading state: this IS the loading state

---

SECTION: Success State
Position: centered (shown after successful verification)
Component(s): Card (flat elevation)
Content:
  - Icon: MailCheck (48px, text-success, centered)
  - Heading: "Email verified" (text-2xl font-bold, centered)
  - Body: "Your email address has been confirmed. You're all set." (text-sm text-secondary, centered)
  - Button: "Go to dashboard" (variant=primary, size=lg, full-width) → /dashboard
Data source: POST /api/v1/auth/verify-email response (returns JWT + user)
Actions: "Go to dashboard" → /dashboard (user is auto-logged in via returned JWT)
Empty state: n/a
Loading state: n/a

---

SECTION: Error State
Position: centered (shown when token is invalid)
Component(s): Card (flat elevation)
Content:
  - Icon: AlertCircle (48px, text-danger, centered)
  - Heading: "Verification failed" (text-2xl font-bold, centered)
  - Body: "This verification link is invalid or has already been used." (text-sm text-secondary, centered)
  - Button: "Resend verification email" (variant=primary, size=lg, full-width) — calls POST /api/v1/auth/resend-verification
  - Link: "Back to sign in" → /login
Data source: error from POST /api/v1/auth/verify-email
Actions:
  - "Resend verification email" — calls resend endpoint, shows success toast
  - "Back to sign in" → /login
Empty state: n/a
Loading state: button spinner on resend

---

FIRST-TIME USER EXPERIENCE: No difference — this page is only reached via email link.

RESPONSIVE BEHAVIOR: Same as /login.

---

--- PAGE: Cancel Account Deletion
Route: /account/cancel-deletion
File: apps/web/app/account/cancel-deletion/page.tsx
Module: 1.6.4 — GdprCompliance
Sprint: Sprint 6
Layout: Auth Card (centered card, no sidebar, no nav)
Auth: Public (uses cancellation token from email link)
Stitch: account_recovery_flow/
---

PURPOSE: Allow a user to cancel a scheduled account deletion by clicking the link in their deletion-scheduled email.

NAVIGATION:
  Breadcrumb: none
  Back link: none
  Page tabs: none

---

SECTION: Processing State
Position: centered (full viewport)
Component(s): none
Content:
  - Spinner (24px, text-brand, centered)
  - Text: "Cancelling deletion request..." (text-sm text-secondary, centered)
Data source: POST /api/v1/profile/cancel-deletion (token from URL query string)
Actions: none (auto-submits on page load)
Empty state: n/a
Loading state: this IS the loading state

---

SECTION: Success State
Position: centered (shown after successful cancellation)
Component(s): Card (flat elevation)
Content:
  - Icon: CheckCircle (48px, text-success, centered)
  - Heading: "Deletion cancelled" (text-2xl font-bold, centered)
  - Body: "Your account deletion has been cancelled. Your account is safe." (text-sm text-secondary, centered)
  - Button: "Sign in to your account" (variant=primary, size=lg, full-width) → /login
Data source: POST /api/v1/profile/cancel-deletion response
Actions: "Sign in to your account" → /login
Empty state: n/a
Loading state: n/a

---

SECTION: Error State
Position: centered (shown when token is invalid or already used)
Component(s): Card (flat elevation)
Content:
  - Icon: AlertCircle (48px, text-danger, centered)
  - Heading: "Link expired or invalid" (text-2xl font-bold, centered)
  - Body: "This cancellation link has expired or already been used. If your account was deleted, please contact support." (text-sm text-secondary, centered)
  - Button: "Go to sign in" (variant=primary, size=lg, full-width) → /login
Data source: error from POST /api/v1/profile/cancel-deletion
Actions: "Go to sign in" → /login
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE: No difference — this page is only reached via email link.

RESPONSIVE BEHAVIOR: Same as /login.

---

# GROUP 2 — DASHBOARD (USER AREA)

---

--- PAGE: Dashboard (Project List)
Route: /dashboard
File: apps/web/app/dashboard/page.tsx
Module: 1.4.1 — ProjectsCRUD
Sprint: Sprint 4
Layout: Dashboard Shell (DOC13 §5.1)
Auth: Requires login
Stitch: dashboard_project_list/
---

PURPOSE: Show the user's projects in a grid so they can open, manage, or create new ones.

NAVIGATION:
  Breadcrumb: none (this is the root dashboard page)
  Back link: none
  Page tabs: none

---

SECTION: Impersonation Banner (conditional — all dashboard pages)
Position: top of content area (below topbar, above page content, full-width)
Component(s): none (inline banner)
Content:
  - Shown only when the current session is an impersonation session (JWT contains impersonatedBy claim)
  - Amber warning banner (bg-amber-50 dark:bg-amber-950/20, border-b border-amber-200, px-6 py-2)
  - UserCheck icon (text-warning, 16px) + "You are viewing as [User Name] ([email])" (text-sm font-medium text-warning)
  - "Exit impersonation" button (variant=ghost, size=sm, text-warning) — calls POST /api/v1/admin/impersonate/exit → redirects to /admin/users
Data source: session JWT (impersonatedBy claim)
Actions: "Exit impersonation" → POST /api/v1/admin/impersonate/exit → redirect to /admin/users
Empty state: n/a (banner hidden when not impersonating)
Loading state: n/a

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): Button
Content:
  - Page title: "Projects" (text-xl font-bold text-primary)
  - Right actions:
    - Search input (w-[240px], placeholder="Search projects...", Search icon inside, filters project grid client-side)
    - Button: "New project" (variant=primary, size=md, Plus icon) → /dashboard/create
Data source: none (static header)
Actions:
  - Search input: filters displayed project cards by name (client-side, debounced 300ms)
  - "New project" → /dashboard/create
Empty state: n/a
Loading state: n/a

---

SECTION: Filter Bar
Position: scrollable (below header, px-6 py-3, border-b)
Component(s): Button (ghost, toggle style)
Content:
  - Filter tabs: "All" | "Starred" | "Trash" (text-sm, active tab has bg-surface-raised)
  - Right: result count "X projects" (text-sm text-tertiary)
Data source: GET /api/v1/projects?status=all|trashed&starred=true
Actions:
  - "All" — shows all non-deleted projects
  - "Starred" — shows only isStarred=true projects
  - "Trash" — shows soft-deleted projects (deletedAt IS NOT NULL)
Empty state: n/a
Loading state: n/a

---

SECTION: Project Grid
Position: scrollable (p-6)
Component(s): ProjectGrid, ProjectCard
Content:
  Each ProjectCard shows:
  - Thumbnail image (aspect-video, rounded-lg, bg-surface-raised if no thumbnail)
  - Project name (text-base font-semibold text-primary, truncated)
  - Build status badge (idle/queued/running/completed/failed — DOC13 §4.4)
  - Published indicator: Globe icon (16px, text-success) + "Live" if publishedAt is set
  - Last updated: "Updated 2 hours ago" (text-xs text-tertiary)
  - Actions menu (MoreHorizontal icon, visible on card hover):
    - "Open builder" → /dashboard/chat/[id]
    - "Settings" → /dashboard/projects/[id]/settings
    - "Star" / "Unstar" — toggles isStarred via PUT /api/v1/projects/:id
    - "Duplicate" — POST /api/v1/projects (copies name + settings)
    - Separator
    - "Move to trash" (text-danger) — DELETE /api/v1/projects/:id (soft delete)
Data source: GET /api/v1/projects?page=1&perPage=20
Actions:
  - Click card body → /dashboard/chat/[id]
  - Actions menu items as described above
Empty state:
  - Icon: FolderOpen (48px, text-tertiary)
  - Title: "Start building something"
  - Description: "Describe your idea and let AI build your first website."
  - CTA: "Create your first project" (variant=primary) → /dashboard/create
Loading state: 6 skeleton cards at ProjectCard dimensions (aspect-video skeleton + 2 skeleton text lines below)

---

SECTION: Trash Banner (conditional)
Position: scrollable (top of content area, when "Trash" filter is active)
Component(s): none (inline alert)
Content:
  - Amber info banner: "Projects in trash are permanently deleted after 30 days."
  - Button: "Empty trash" (variant=danger, size=sm) — confirms then permanently deletes all trashed projects
Data source: none
Actions: "Empty trash" — opens confirmation modal, then calls DELETE for each trashed project
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE:
No projects exist. The entire grid area shows the empty state with large CTA. An onboarding tooltip appears on the "New project" button: "Click here to create your first AI-powered website."

RESPONSIVE BEHAVIOR:
Grid: 3 columns on desktop (lg), 2 columns on tablet (md), 1 column on mobile. Search input collapses to icon-only on mobile. Filter tabs become a Select dropdown on mobile.

---

--- PAGE: Create Project
Route: /dashboard/create
File: apps/web/app/dashboard/create/page.tsx
Module: 1.4.1 — ProjectsCRUD
Sprint: Sprint 4
Layout: Dashboard Shell (DOC13 §5.1)
Auth: Requires login
Stitch: create_project/
---

PURPOSE: Guide the user through creating a new project by choosing a name, optional template, and optional initial prompt.

NAVIGATION:
  Breadcrumb: "Dashboard > New project"
  Back link: "← Back to projects" → /dashboard
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): none
Content:
  - Page title: "New project" (text-xl font-bold)
  - Breadcrumb: "Dashboard > New project" (text-sm text-tertiary)
Data source: none
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Project Details Form
Position: scrollable (max-w-2xl mx-auto p-6)
Component(s): Input, Textarea, Button
Content:
  - Label: "Project name" * — Input type=text, placeholder="My Portfolio Website", maxlength=100
    - Helper text: "Give your project a clear, descriptive name"
  - Label: "Description" (optional) — Textarea, placeholder="A personal portfolio showcasing my design work", min-h-[80px]
    - Helper text: "Optional — helps you remember what this project is for"
Data source: POST /api/v1/projects
Actions: none (form continues below)
Empty state: n/a
Loading state: n/a

---

SECTION: Template Selector
Position: scrollable (below project details, p-6 pt-0)
Component(s): TemplateSelector
Content:
  - Section heading: "Start from a template" (text-base font-semibold)
  - Section subheading: "Choose a starter template or start from scratch" (text-sm text-secondary)
  - Template grid (3 columns): each template card shows:
    - Template thumbnail (aspect-video, rounded-lg)
    - Template name (text-sm font-medium)
    - Plan badge if template requires a paid plan (e.g. "Pro" badge)
  - "Blank project" option (first card, always): Code2 icon + "Start from scratch"
  - Selected template: highlighted with violet border + CheckCircle overlay
Data source: GET /api/v1/templates (filtered to user's plan)
Actions: Click template card to select it (single-select)
Empty state: Only "Blank project" card shown if no templates exist
Loading state: 6 skeleton template cards

---

SECTION: Initial Prompt
Position: scrollable (below template selector, p-6 pt-0)
Component(s): Textarea, Button
Content:
  - Section heading: "Describe your website" (text-base font-semibold)
  - Section subheading: "Tell the AI what you want to build. You can always refine it later." (text-sm text-secondary)
  - Textarea: placeholder="Build me a landing page for a SaaS product called 'Launchpad'. It should have a hero section, features grid, pricing table, and a contact form. Use a clean, modern design with a blue color scheme.", min-h-[120px]
  - Helper text: "This becomes your first message in the builder"
Data source: none (stored locally, sent with project creation)
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Create Button
Position: scrollable (bottom of form, right-aligned)
Component(s): Button
Content:
  - Plan limit notice (conditional): "You have X of Y projects. Upgrade to create more." (text-sm text-warning, shown when near limit)
  - Button: "Create project" (variant=primary, size=lg) — creates project and redirects to /dashboard/chat/[id]
  - Button: "Cancel" (variant=ghost, size=lg) → /dashboard
Data source: POST /api/v1/projects
Actions:
  - "Create project" — submits form, on success redirects to /dashboard/chat/[newProjectId]
  - "Cancel" → /dashboard
Empty state: n/a
Loading state: "Create project" button shows spinner, label "Creating..."

---

FIRST-TIME USER EXPERIENCE:
No difference — this page is always the same. If user arrived from the empty state CTA, the page is pre-focused on the project name field.

RESPONSIVE BEHAVIOR:
Template grid: 3 columns on desktop, 2 on tablet, 1 on mobile. Form is full-width on mobile with standard padding.

---

--- PAGE: Project Detail / Redirect
Route: /dashboard/projects/[id]
File: apps/web/app/dashboard/projects/[id]/page.tsx
Module: 1.4.1 — ProjectsCRUD
Sprint: Sprint 4
Layout: Dashboard Shell (DOC13 §5.1)
Auth: Requires login
Stitch: none (redirect only — no visual screen)
---

PURPOSE: Redirect the user to the builder chat page for this project. This route exists as a canonical project URL that always resolves to the active view.

NAVIGATION:
  Breadcrumb: none
  Back link: none
  Page tabs: none

---

SECTION: Redirect Handler
Position: full page
Component(s): none (server component)
Content:
  - Server-side redirect: immediately calls redirect('/dashboard/chat/[id]')
  - If project not found or unauthorized: redirect to /dashboard with error toast
  - If project is deleted: redirect to /dashboard with toast "This project has been moved to trash"
Data source: GET /api/v1/projects/:id (server-side, checks ownership)
Actions: none (automatic redirect)
Empty state: n/a
Loading state: Brief loading spinner while server validates project ownership

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR: No UI — immediate redirect.

---

--- PAGE: Project Settings
Route: /dashboard/projects/[id]/settings
File: apps/web/app/dashboard/projects/[id]/settings/page.tsx
Module: 1.4.1 — ProjectsCRUD
Sprint: Sprint 4
Layout: Settings Page Pattern (DOC13 §5.3) within Dashboard Shell
Auth: Requires login
Stitch: project_settings/
---

PURPOSE: Allow the user to configure project metadata, custom AI instructions, publishing settings, and danger zone actions.

NAVIGATION:
  Breadcrumb: "Dashboard > [Project Name] > Settings"
  Back link: "← Back to builder" → /dashboard/chat/[id]
  Page tabs: General | Publishing | Danger Zone

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): none
Content:
  - Page title: "Project Settings" (text-xl font-bold)
  - Breadcrumb: "Dashboard > [Project Name] > Settings"
Data source: GET /api/v1/projects/:id
Actions: none
Empty state: n/a
Loading state: Skeleton text for project name in breadcrumb

---

SECTION: General Tab — Project Details
Position: scrollable (max-w-2xl mx-auto p-6)
Component(s): Input, Textarea, Button
Content:
  Two-column form rows (DOC13 §4.10):
  - Row: "Project name" / Input type=text, current value pre-filled, maxlength=100
  - Row: "Description" / Textarea, current value pre-filled, min-h-[80px]
  - Row: "Custom AI instructions" / Textarea, placeholder="Always use TypeScript. Prefer Tailwind CSS. Keep components small and focused.", min-h-[120px]
    - Helper text: "These instructions are injected into every build prompt for this project"
  - Row: "Theme preset" / Select with options: "None", "Minimal", "Bold", "Elegant", "Playful", "Corporate"
    - Helper text: "Sets the visual style the AI uses when generating your website"
Data source: GET /api/v1/projects/:id, PUT /api/v1/projects/:id
Actions:
  - "Save changes" button (right-aligned, variant=primary, appears only when form is dirty — DOC13 §5.3)
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: Publishing Tab — Subdomain & Visibility
Position: scrollable (max-w-2xl mx-auto p-6)
Component(s): Input, Select, Button
Content:
  Two-column form rows:
  - Row: "Subdomain" / Input type=text, placeholder="my-portfolio", current subdomain pre-filled
    - Helper text: "Your site will be live at [subdomain].yourdomain.com"
    - Error: "This subdomain is already taken" (inline)
  - Row: "Published title" / Input type=text, placeholder="My Portfolio — Built with WebSwiftAI"
    - Helper text: "Used as the browser tab title and SEO title"
  - Row: "Published description" / Textarea, placeholder="A personal portfolio showcasing my design work"
    - Helper text: "Used as the SEO meta description"
  - Row: "Visibility" / Select: "Public" | "Private"
    - Helper text: "Private sites are only accessible to you when logged in"
  - Row: "Custom domain" (shown only if plan.enableCustomDomains=true) / Input type=text, placeholder="www.mysite.com"
    - Helper text: "Point your domain's A record to [server IP] to connect it"
    - Status badge: "Pending DNS verification" | "Verified" | "SSL active"
    - Button: "Verify now" (variant=secondary, size=sm) — calls POST /api/v1/projects/:id/domain/verify
  - Upgrade prompt (shown if plan.enableCustomDomains=false): "Custom domains are available on Pro and above. Upgrade your plan."
Data source: GET /api/v1/projects/:id, GET /api/v1/projects/:id/domain, PUT /api/v1/projects/:id/subdomain
Actions:
  - "Save changes" (right-aligned, variant=primary, appears when dirty)
  - "Verify now" — triggers DNS check
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: Danger Zone Tab
Position: scrollable (max-w-2xl mx-auto p-6)
Component(s): Button, Card (flat)
Content:
  - Card with red border (border-rose-200 dark:border-rose-900):
    - Row: "Delete project"
      - Description: "Permanently remove this project and all its files. This action cannot be undone."
      - Button: "Delete project" (variant=danger, size=sm) — opens confirmation modal
    - Separator
    - Row: "Clear conversation history"
      - Description: "Remove all chat messages and build history for this project. The built files are not affected."
      - Button: "Clear history" (variant=danger, size=sm) — opens confirmation modal
Data source: DELETE /api/v1/projects/:id, DELETE /api/v1/projects/:id/chat/history
Actions:
  - "Delete project" — opens Modal (sm): "Delete project?" / "This will permanently delete [Project Name] and all its files. Type the project name to confirm." / Input for confirmation / "Delete" (danger) + "Cancel"
  - "Clear history" — opens Modal (sm): "Clear conversation history?" / "This will remove all chat messages. Your built website files will not be affected." / "Clear history" (danger) + "Cancel"
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR:
Two-column form rows stack to single column on mobile (label above input). Tab navigation becomes a Select dropdown on mobile.

---

--- PAGE: Builder (Chat)
Route: /dashboard/chat/[projectId]
File: apps/web/app/dashboard/chat/[projectId]/page.tsx
Module: 1.4.10 — ChatUI
Sprint: Sprint 4
Layout: Builder Layout (DOC13 §6.1) — full-screen, no Dashboard Shell sidebar
Auth: Requires login
Stitch: builder_chat_updated/ (supersedes builder_chat/)
---

PURPOSE: The core product experience — a split-panel interface where the user converses with the AI to build, iterate, and preview their website in real time.

NAVIGATION:
  Breadcrumb: none (builder is full-screen)
  Back link: "← Back" (ArrowLeft icon, ghost button in topbar) → /dashboard
  Page tabs: none

---

SECTION: Builder Topbar
Position: sticky (h-12, border-b, bg-surface, z-10)
Component(s): Button, BuildStatusBadge (inline component per DOC13 §6.3)
Content:
  Left cluster:
  - Back button: ArrowLeft icon (ghost, size=icon) → /dashboard
  - Project name: editable inline (text-sm font-medium, click to edit, ChevronDown icon, saves via PUT /api/v1/projects/:id on blur)
  - Build status badge (DOC13 §6.3) — 6 states:
    1. idle: gray dot + "Ready"
    2. queued: amber pulsing dot + "Queued..."
    3. running: violet spinning dot + "Building..." + elapsed time (e.g. "0:42")
    4. completed: green dot + "Built" + "in 1:23"
    5. failed: red dot + "Failed" + "View error" link (scrolls to error message in chat)
    6. published: Globe icon (text-success) + "Live"
  Right cluster:
  - "Preview" button (ghost, size=sm, ExternalLink icon) — opens published URL in new tab (disabled if not published)
  - "Publish" button (variant=primary, size=sm) — opens PublishModal if not published; calls POST /api/v1/projects/:id/publish
  - Settings button (Settings icon, ghost, size=icon) — opens ProjectSettingsPanel slide-out
Data source: GET /api/v1/projects/:id (project name, buildStatus, publishedAt)
Actions:
  - Back → /dashboard
  - Project name click → inline edit mode
  - "Preview" → opens publishedUrl in new tab
  - "Publish" → PublishModal or direct publish call
  - Settings → ProjectSettingsPanel slide-out
Empty state: n/a
Loading state: Skeleton text for project name

---

SECTION: Left Panel — Chat History
Position: scrollable (flex-1, overflow-y-auto, w-[360px], border-r)
Component(s): ChatMessage, ThinkingMessage, ToolCallMessage, ActionMessage, AssistantMessage, UserMessage, ErrorMessage, ActivityMessage, ScrollArea
Content:
  The chat history renders a chronological list of BuilderEvent items. Each event type renders a distinct component (DOC13 §6.2):

  Message Type 1 — User Message:
  - Right-aligned violet bubble (bg-primary, text-white, rounded-2xl rounded-br-sm)
  - Content: user's prompt text
  - Timestamp: text-xs text-tertiary below bubble

  Message Type 2 — Assistant Text Message:
  - Left-aligned, no bubble
  - Sparkles icon (6×6, bg-info rounded-full) + markdown-rendered text
  - Supports: bold, italic, inline code, code blocks, bullet lists

  Message Type 3 — Thinking Message:
  - Animated 3-dot indicator (text-tertiary) + "Thinking (step N)" label (italic, text-xs)
  - Collapsible: click to expand raw thinking content in monospace pre block (max-h-48, overflow-y-auto)
  - Collapsed by default

  Message Type 4 — Tool Call Message:
  - bg-surface-raised border rounded-lg
  - Wrench icon (text-tertiary) + tool name in JetBrains Mono (text-blue-600) + truncated params preview
  - Collapsible: click to expand full JSON params (max-h-32, overflow-y-auto)

  Message Type 5 — Tool Result Message:
  - Compact bar below tool call
  - Success: bg-success, CheckCircle icon (text-success), truncated output
  - Failure: bg-error, XCircle icon (text-danger), error message

  Message Type 6 — Action Message:
  - Full-width bg-info bar
  - Loader2 (spinning, text-brand) or CheckCircle (text-success) + action description text
  - Examples: "Creating src/components/Hero.tsx", "Installing dependencies", "Running build"

  Message Type 7 — Error Message:
  - Full-width bg-error border-danger rounded-lg
  - AlertCircle icon + error title (text-danger font-medium) + error detail (text-danger opacity-80)
  - "Try again" ghost button if error is recoverable

  Message Type 8 — System / Activity Message (summarization):
  - Centered, text-xs text-tertiary
  - "History compacted — 42% reduction (8 turns summarized)"
  - Subtle divider line on both sides

Data source:
  - Initial load: GET /api/v1/projects/:id/chat/history
  - Real-time: Socket.io events on room session:{sessionId} (builder:thinking, builder:action, builder:tool_call, builder:tool_result, builder:message, builder:error, builder:complete, summarization_complete)
Actions:
  - Scroll to bottom on new message (auto-scroll, paused if user has scrolled up)
  - "View error" link in topbar scrolls to latest error message
Empty state:
  - Icon: MessageSquare (48px, text-tertiary, centered)
  - Title: "Start a conversation"
  - Description: "Describe what you want to build and the AI will get to work."
Loading state: 3 skeleton message rows (alternating left/right alignment)

---

SECTION: Left Panel — Chat Input Area
Position: bottom (border-t, p-3, bg-surface, flex-shrink-0)
Component(s): Textarea, Button, FileAttachment, CreditDisplay
Content:
  - Textarea: min-h-[72px], resize-none, text-sm, placeholder="Describe what you want to build or change..."
    - Disabled when build is running (opacity-60, cursor-not-allowed)
    - Keyboard shortcut: Cmd/Ctrl+Enter to send
  - File attachment chips (shown above textarea when files are attached):
    - Each chip: filename (truncated) + X button to remove
    - Max 5 attachments per message
  Suggestion chips (shown above textarea when no files attached and chat is idle):
  - Fetched from GET /api/v1/projects/:id/suggestions (proxies to AI service)
  - Renders up to 3 chips as ghost pill buttons (text-xs, rounded-full, border, truncated to 40 chars)
  - Clicking a chip pre-fills the textarea with the suggestion text
  - Hidden when build is running or when user has started typing
  Bottom row:
  - Left: Paperclip icon button (ghost, h-7 w-7) — opens file picker, uploads to R2 via useChatFileUpload
  - Right: Credits display: "[N] credits remaining · This build: [X] credits" (text-xs text-tertiary; turns text-danger when remaining < selectedModelCost × 2)
  - Right: "Stop" button (variant=danger, size=sm) — shown when isBuilding=true, calls POST /api/v1/projects/:id/build/stop
  - Right: "Send" button (variant=primary, size=sm) — shown when isBuilding=false, submits message
  Credit depletion state (shown when remaining credits < selectedModelCost and not usingOwnKey):
  - Textarea is disabled
  - "Send" button is replaced by a disabled "Out of credits" button (variant=primary, size=sm, disabled=true)
  - Bottom row shows: AlertCircle icon (text-danger) + "You need [X] credits for this build but only have [Y] remaining" (text-xs text-danger)
  - "Upgrade plan" button (variant=primary, size=sm) → /dashboard/billing/plans
  - "Use your own API key" link (text-xs text-link) → /dashboard/settings/ai
Data source:
  - Credits: GET /api/v1/projects/:id/build-credits
  - Send: POST /api/v1/projects/:id/chat/message
  - File upload: POST /api/v1/projects/:id/files/upload-url → direct R2 upload
Actions:
  - Paperclip → file picker (image/*, .pdf, .txt, .csv, max 10MB each)
  - "Send" → POST chat/message with { message, attachments? }
  - "Stop" → POST build/stop
  - Cmd+Enter → same as "Send"
Empty state: n/a
Loading state: "Send" button shows spinner while message is being submitted (before Socket.io events start)

---

SECTION: Right Panel — Preview Frame
Position: flex-1, overflow-auto, bg-canvas
Component(s): PreviewFrame, PreviewInspector
Content:
  The preview frame has 4 distinct states (DOC13 §6.4):

  State 1 — Empty (no build yet):
  - Code2 icon (64px, text-tertiary, centered)
  - Text: "Your website will appear here" (text-base text-secondary)
  - Subtext: "Send a message to start building" (text-sm text-tertiary)

  State 2 — Loading (build in progress):
  - Full-area skeleton (rounded-xl, animated pulse)
  - Centered overlay text: "Building your website..." (text-sm text-tertiary)

  State 3 — Live Preview:
  - Viewport toggle bar (floating, centered above iframe, bg-surface border rounded-lg shadow-sm):
    - Mobile (375px): Smartphone icon
    - Tablet (768px): Tablet icon
    - Desktop (100%): Monitor icon
    - Active viewport: variant=secondary, others: variant=ghost
  - iframe (rounded-xl shadow-lg, border, bg-white, transition-all duration-200 on width change)
    - src: /api/preview/[projectId]
    - Refresh button (RefreshCw icon, ghost, h-7 w-7, top-right of preview toolbar)
  - Preview toolbar (h-10, px-4, border-b, bg-surface, flex items-center):
    - URL bar (read-only, shows preview URL, text-xs font-mono text-tertiary)
    - Viewport toggles (right side)
    - Refresh button (far right)

  State 4 — Inspect Mode:
  - Inspect toggle button (bottom-right of preview, floating, bg-surface border rounded-lg shadow-sm)
  - When active: click any element in iframe → highlights it with violet outline
  - Inspector panel slides in from right (w-[280px], bg-surface, border-l):
    - Element selector (text-xs font-mono, e.g. "div.hero-section > h1")
    - Computed styles summary
    - "Edit this element" button → pre-fills chat input with "Edit the [element] in the hero section..."

Data source:
  - Preview URL: /api/preview/[projectId] (served from R2/storage)
  - Inspect: postMessage API between parent and iframe
Actions:
  - Viewport toggle → changes iframe width with CSS transition
  - Refresh → reloads iframe
  - Inspect toggle → enables/disables click-to-inspect mode
  - Element click (inspect mode) → shows inspector panel, pre-fills chat input
Empty state: State 1 as described above
Loading state: State 2 as described above

---

SECTION: Project Settings Panel (Slide-out)
Position: overlay (slides in from right, w-[320px], bg-surface, border-l, shadow-lg)
Component(s): ProjectSettingsPanel, Select, Textarea, Switch
Content:
  - Panel header: "Project settings" (text-base font-semibold) + X close button
  - Section: "Appearance"
    - Row: "Theme preset" / Select: None | Minimal | Bold | Elegant | Playful | Corporate
  - Section: "AI Instructions"
    - Row: "Custom instructions" / Textarea (min-h-[100px]), placeholder="Always use TypeScript..."
  - Section: "Publishing"
    - Row: "Visibility" / Select: Public | Private
    - Row: "Subdomain" / Input (editable)
  - Save button (variant=primary, full-width, appears when dirty)
Data source: GET /api/v1/projects/:id, PUT /api/v1/projects/:id
Actions:
  - Save → PUT /api/v1/projects/:id
  - Close → hides panel
Empty state: n/a
Loading state: Skeleton form fields while project data loads

---

FIRST-TIME USER EXPERIENCE:
No conversation history. Preview frame shows State 1 (empty). Chat input is focused. A subtle tooltip on the input: "Describe your website idea to get started." If project was created with an initialPrompt, that prompt is pre-filled in the input and the user just needs to press Send.

RESPONSIVE BEHAVIOR:
On mobile: left panel (chat) takes full width. Preview frame is hidden. A "Preview" tab button at the bottom switches between chat and preview views. Topbar collapses: project name truncated, only essential buttons shown.

---

--- PAGE: File Manager
Route: /dashboard/files/[projectId]
File: apps/web/app/dashboard/files/[projectId]/page.tsx
Module: 1.4.3 — FileManagerUI
Sprint: Sprint 4
Layout: Dashboard Shell (DOC13 §5.1)
Auth: Requires login
Stitch: project_files/
---

PURPOSE: Allow the user to upload, browse, and delete project asset files (images, PDFs, CSVs) that can be referenced in chat prompts.

NAVIGATION:
  Breadcrumb: "Dashboard > [Project Name] > Files"
  Back link: "← Back to builder" → /dashboard/chat/[projectId]
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): Button
Content:
  - Page title: "Project Files" (text-xl font-bold)
  - Storage usage bar (right side): "X.X MB of Y MB used" (text-sm text-tertiary) + Progress bar (w-[120px])
  - Button: "Upload file" (variant=primary, size=md, Upload icon)
Data source: GET /api/v1/projects/:id/files (returns storageUsedBytes, storageMaxBytes)
Actions:
  - "Upload file" → opens file picker dialog
Empty state: n/a
Loading state: Skeleton for storage bar

---

SECTION: Drop Zone
Position: scrollable (p-6, shown when no files exist OR always as top area)
Component(s): none (custom drag-drop area)
Content:
  - Dashed border area (border-2 border-dashed border-border rounded-xl, p-12)
  - Upload icon (48px, text-tertiary, centered)
  - Text: "Drag and drop files here" (text-sm font-medium text-primary, centered)
  - Subtext: "or click to browse — Images, PDFs, CSVs up to 10MB each" (text-xs text-tertiary, centered)
  - Active drag state: border-brand bg-violet-50 dark:bg-violet-950/20
Data source: POST /api/v1/projects/:id/files/upload-url → direct R2 upload
Actions:
  - Drop files → upload each file
  - Click → opens file picker
Empty state: n/a
Loading state: Upload progress bar per file (shown during upload)

---

SECTION: Files List
Position: scrollable (below drop zone, p-6 pt-0)
Component(s): DataTable (simplified, no pagination for <50 files)
Content:
  Table columns:
  - File name (text-sm font-medium, File icon prefix based on type)
  - Type (text-xs text-tertiary, e.g. "image/jpeg", "application/pdf")
  - Size (text-sm text-tertiary, formatted: "1.2 MB")
  - Uploaded (text-sm text-tertiary, relative: "3 days ago")
  - Actions (visible on row hover):
    - "Copy URL" (Link icon) — copies R2 public URL to clipboard, shows success toast "URL copied"
    - "Delete" (Trash icon, text-danger) — opens confirmation modal
Data source: GET /api/v1/projects/:id/files
Actions:
  - "Copy URL" → copies file URL to clipboard
  - "Delete" → Modal: "Delete file?" / "This will permanently remove [filename]." / "Delete" (danger) + "Cancel"
Empty state:
  - Icon: FolderOpen (48px, text-tertiary)
  - Title: "No files uploaded"
  - Description: "Upload images and assets to use in your project."
  - CTA: "Upload file" (variant=primary, size=sm)
Loading state: 4 skeleton table rows

---

FIRST-TIME USER EXPERIENCE:
No files. Drop zone is prominent. Empty state shown below drop zone.

RESPONSIVE BEHAVIOR:
Table collapses to card list on mobile. Each card shows filename, size, and action buttons. Drop zone remains full-width.

---

--- PAGE: Billing
Route: /dashboard/billing
File: apps/web/app/dashboard/billing/page.tsx
Module: 1.3.3 — StripePayments
Sprint: Sprint 3
Layout: Dashboard Shell (DOC13 §5.1)
Auth: Requires login
Stitch: billing/
---

PURPOSE: Show the user their current subscription plan, billing status, and transaction history.

NAVIGATION:
  Breadcrumb: "Dashboard > Billing"
  Back link: none
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): Button
Content:
  - Page title: "Billing" (text-xl font-bold)
  - Button: "Manage subscription" (variant=secondary, size=md) — calls POST /api/v1/billing/portal → redirects to Stripe Customer Portal (shown only if gateway=stripe and subscription is active)
Data source: GET /api/v1/billing/subscription
Actions:
  - "Manage subscription" → Stripe Customer Portal URL
Empty state: n/a
Loading state: n/a

---

SECTION: Current Plan Card
Position: scrollable (p-6)
Component(s): Card (default elevation), Badge
Content:
  - Card heading: "Current plan" (text-base font-semibold)
  - Plan name: e.g. "Pro" (text-2xl font-bold text-primary)
  - Plan price: e.g. "$29/month" (text-lg text-secondary)
  - Status badge: "Active" (success) | "Expired" (danger) | "Cancelled" (warning) | "Pending" (info)
  - Renewal date: "Renews on March 15, 2027" (text-sm text-secondary) — or "Expires on [date]" if cancelled
  - Build credits usage:
    - Label: "Build credits this month" (text-sm text-secondary)
    - Progress bar (full-width, brand color)
    - Text: "42 of 100 credits used" (text-xs text-tertiary)
  - Button: "Upgrade plan" (variant=primary, size=sm) → /dashboard/billing/plans (shown if not on highest plan)
  - Button: "View all plans" (variant=secondary, size=sm) → /dashboard/billing/plans
Data source: GET /api/v1/auth/me (plan, subscription, buildCredits), GET /api/v1/billing/subscription
Actions:
  - "Upgrade plan" → /dashboard/billing/plans
  - "View all plans" → /dashboard/billing/plans
Empty state: Free plan card: "You're on the Free plan. Upgrade to unlock more credits and features."
Loading state: Skeleton card (3 skeleton lines + skeleton progress bar)

---

SECTION: Transaction History
Position: scrollable (p-6 pt-0)
Component(s): DataTable (simplified)
Content:
  - Section heading: "Transaction history" (text-base font-semibold)
  Table columns:
  - Date (text-sm, formatted: "Jan 15, 2026")
  - Description (text-sm font-medium, e.g. "Pro Plan — Monthly", "Bank Transfer — Pro Plan")
  - Amount (text-sm, formatted: "$29.00")
  - Status badge: "Completed" (success) | "Pending" (warning) | "Failed" (danger) | "Refunded" (info)
  - Actions (visible on row hover):
    - "Download invoice" (Download icon) — calls GET /api/v1/billing/invoice/:transactionId → PDF download
Data source: GET /api/v1/billing/transactions?page=1&perPage=20
Actions:
  - "Download invoice" → PDF download
  - Pagination: standard DataTable pagination
Empty state:
  - Icon: Receipt (48px, text-tertiary)
  - Title: "No transactions yet"
  - Description: "Your payment history will appear here once you subscribe."
Loading state: 3 skeleton table rows

---

FIRST-TIME USER EXPERIENCE:
User is on free plan. Current plan card shows free plan details with prominent "Upgrade plan" CTA. Transaction history shows empty state.

RESPONSIVE BEHAVIOR:
Current plan card is full-width on mobile. Transaction table collapses to card list on mobile.

---

--- PAGE: Plan Selection
Route: /dashboard/billing/plans
File: apps/web/app/dashboard/billing/plans/page.tsx
Module: 1.3.3 — StripePayments
Sprint: Sprint 3
Layout: Dashboard Shell (DOC13 §5.1)
Auth: Requires login
Stitch: plans/
---

PURPOSE: Display all available plans so the user can select and subscribe to one.

NAVIGATION:
  Breadcrumb: "Dashboard > Billing > Plans"
  Back link: "← Back to billing" → /dashboard/billing
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): none
Content:
  - Page title: "Choose a plan" (text-xl font-bold)
  - Subheading: "Upgrade to unlock more build credits, projects, and features" (text-sm text-secondary)
Data source: none
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Billing Period Toggle
Position: scrollable (p-6 pb-0, centered)
Component(s): Button (toggle group)
Content:
  - Toggle: "Monthly" | "Yearly" (save 20% badge on Yearly)
  - Active period: bg-surface-raised, rounded-lg
Data source: none (client state)
Actions: Toggle switches displayed prices between monthly and yearly
Empty state: n/a
Loading state: n/a

---

SECTION: Plan Cards Grid
Position: scrollable (p-6)
Component(s): PlanCard
Content:
  Each PlanCard shows:
  - Plan name (text-xl font-bold)
  - "Most popular" badge (info variant, shown if plan.isPopular=true)
  - Price: "$X/month" or "$X/year" (text-3xl font-bold) — switches with billing period toggle
  - Description (text-sm text-secondary)
  - Features list (CheckCircle icon, text-sm, each feature from plan.features array)
  - Limits summary:
    - "X build credits/month" (or "Unlimited" if monthlyBuildCredits=-1)
    - "X projects max" (or "Unlimited" if maxProjects=null)
    - "Subdomain hosting" (shown if enableSubdomains=true)
    - "Custom domains" (shown if enableCustomDomains=true)
    - "Use your own AI API key" (shown if allowUserAiApiKey=true)
  - CTA button:
    - Current plan: "Current plan" (disabled, variant=secondary)
    - Upgrade: "Upgrade to [Plan Name]" (variant=primary)
    - Downgrade: "Downgrade to [Plan Name]" (variant=secondary)
    - Free plan: "Downgrade to Free" (variant=ghost)
Data source: GET /api/v1/billing/plans (public endpoint, sorted by sortOrder)
Actions:
  - CTA button → opens PaymentMethodSelector modal (if upgrading)
Empty state: n/a
Loading state: 3 skeleton plan cards

---

SECTION: Payment Method Modal
Position: overlay (Dialog, size=md)
Component(s): PaymentMethodSelector, BankTransferInstructions
Content:
  - Modal title: "Subscribe to [Plan Name]" (text-lg font-bold)
  - Payment method options (shown as radio cards):
    - "Credit / Debit Card" (Stripe) — CreditCard icon
    - "PayPal" — PayPal logo
    - "Bank Transfer" — Building2 icon
    - "Referral Credits" (shown only if user.referralCreditBalance >= plan.price) — Gift icon + "Balance: $X.XX"
  - Selected method details:
    - Stripe: "You'll be redirected to Stripe Checkout to complete payment securely."
    - PayPal: "You'll be redirected to PayPal to approve the payment."
    - Bank Transfer: Bank details form (account name, account number, routing number, reference code)
    - Referral Credits: "Your referral credit balance of $X.XX will be applied. Remaining balance: $Y.YY."
  - Footer: "Cancel" (ghost) + "Continue" (primary)
Data source: POST /api/v1/billing/subscribe/:planId
Actions:
  - "Continue" with Stripe → redirects to Stripe Checkout URL
  - "Continue" with PayPal → redirects to PayPal approval URL
  - "Continue" with Bank Transfer → shows BankTransferInstructions, creates pending transaction
  - "Continue" with Referral Credits → activates subscription immediately
Empty state: n/a
Loading state: "Continue" button spinner

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR:
Plan cards stack to single column on mobile. Payment modal is full-screen on mobile.

---

--- PAGE: Referral Dashboard
Route: /dashboard/referral
File: apps/web/app/dashboard/referral/page.tsx
Module: 1.6.1 — ReferralSystem
Sprint: Sprint 6
Layout: Dashboard Shell (DOC13 §5.1)
Auth: Requires login
Stitch: referrals/
---

PURPOSE: Show the user their referral code, sharing tools, earnings stats, and referral credit balance.

NAVIGATION:
  Breadcrumb: "Dashboard > Referrals"
  Back link: none
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): none
Content:
  - Page title: "Referrals" (text-xl font-bold)
Data source: none
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Referral Code Card
Position: scrollable (p-6)
Component(s): Card (default), Button
Content:
  - Card heading: "Your referral link" (text-base font-semibold)
  - Referral URL display: "https://app.yourdomain.com/register?ref=YOURCODE" (text-sm font-mono, bg-surface-raised, rounded-md, px-3 py-2)
  - Button: "Copy link" (variant=secondary, size=sm, Copy icon) — copies URL to clipboard, shows "Copied!" toast
  - Button: "Share on Twitter" (variant=ghost, size=sm, Twitter icon) — opens Twitter share intent
  - Referral code (text-xs text-tertiary): "Code: YOURCODE"
Data source: GET /api/v1/referral/code (generates code if none exists)
Actions:
  - "Copy link" → clipboard copy + toast
  - "Share on Twitter" → opens twitter.com/intent/tweet with pre-filled text
Empty state: Button "Generate referral link" (variant=primary) — calls POST /api/v1/referral/code/generate
Loading state: Skeleton card

---

SECTION: Stats Cards
Position: scrollable (p-6 pt-0)
Component(s): StatsCard (4-column grid, DOC13 §5.5)
Content:
  - Card 1: "Link clicks" — value: N (Link icon, bg-info)
  - Card 2: "Sign-ups" — value: N (UserPlus icon, bg-info)
  - Card 3: "Conversions" — value: N (CheckCircle icon, bg-success)
  - Card 4: "Credit balance" — value: "$X.XX" (DollarSign icon, bg-success)
Data source: GET /api/v1/referral/stats
Actions: none
Empty state: All stats show "0"
Loading state: 4 skeleton stat cards

---

SECTION: Referral History Table
Position: scrollable (p-6 pt-0)
Component(s): DataTable (simplified)
Content:
  - Section heading: "Referred users" (text-base font-semibold)
  Table columns:
  - User (avatar + name/email, text-sm)
  - Signed up (text-sm text-tertiary, relative date)
  - Status badge: "Signed up" (info) | "Converted" (success)
  - Commission (text-sm, "$X.XX" or "—" if not converted)
Data source: GET /api/v1/referral/stats (referrals array)
Actions: none
Empty state:
  - Icon: Users (48px, text-tertiary)
  - Title: "No referrals yet"
  - Description: "Share your referral link to start earning credits when friends sign up."
Loading state: 3 skeleton table rows

---

SECTION: How It Works
Position: scrollable (p-6 pt-0)
Component(s): Card (flat)
Content:
  - Card heading: "How referrals work" (text-base font-semibold)
  - Step 1: Share icon + "Share your unique referral link with friends"
  - Step 2: UserPlus icon + "They sign up using your link"
  - Step 3: DollarSign icon + "When they subscribe to a paid plan, you earn referral credits"
  - Step 4: Gift icon + "Use your credits to pay for your own subscription"
Data source: none (static)
Actions: none
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE:
No referral code exists yet. The referral code card shows a "Generate referral link" button instead of the code. Stats all show 0.

RESPONSIVE BEHAVIOR:
Stats grid: 2 columns on mobile. Referral URL truncated on mobile with copy button prominent.

---

--- PAGE: Profile Settings
Route: /dashboard/settings
File: apps/web/app/dashboard/settings/page.tsx
Module: 1.2.3 — UserProfile
Sprint: Sprint 2
Layout: Settings Page Pattern (DOC13 §5.3) within Dashboard Shell
Auth: Requires login
Stitch: profile_settings/
---

PURPOSE: Allow the user to update their profile information, avatar, password, and account locale.

NAVIGATION:
  Breadcrumb: "Dashboard > Settings"
  Back link: none
  Page tabs: Profile | AI Settings | Notifications (left nav per DOC13 §5.3)

---

SECTION: Settings Left Nav
Position: sticky (top-8, w-48, flex-shrink-0)
Component(s): SettingsTabs (nav items)
Content:
  - "Profile" (active on this page)
  - "AI Settings" → /dashboard/settings/ai
  - "Notifications" → /dashboard/settings/notifications
Data source: none
Actions: Nav links route to respective settings pages
Empty state: n/a
Loading state: n/a

---

SECTION: Avatar Section
Position: scrollable (settings content area, first section)
Component(s): Avatar, Button
Content:
  Two-column form row:
  - Label: "Profile photo" / Helper: "JPG, PNG or GIF. Max 2MB."
  - Right: Avatar (64px, rounded-full) + "Upload photo" button (variant=secondary, size=sm) + "Remove" link (text-sm text-danger, shown if avatar exists)
Data source: GET /api/v1/profile (user.avatar), POST /api/v1/profile/avatar, DELETE /api/v1/profile/avatar
Actions:
  - "Upload photo" → file picker (image/*, max 2MB), uploads to R2
  - "Remove" → DELETE /api/v1/profile/avatar, resets to initials avatar
Empty state: n/a
Loading state: Avatar skeleton circle during upload

---

SECTION: Personal Information
Position: scrollable (settings content, below avatar)
Component(s): Input, Select, Button
Content:
  Section heading: "Personal information" + border-t
  Two-column form rows:
  - Row: "Full name" / Input type=text, current name pre-filled
  - Row: "Email address" / Input type=email, current email pre-filled, disabled (read-only)
    - Helper text: "Contact support to change your email address"
  - Row: "Language" / Select: English | Spanish | French | German | Portuguese | Arabic | Chinese | Japanese | Russian | Italian
    - Helper text: "Sets the language for the application interface"
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/profile, PUT /api/v1/profile
Actions:
  - "Save changes" → PUT /api/v1/profile { name, locale }
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: Change Password
Position: scrollable (settings content, below personal info)
Component(s): Input, Button
Content:
  Section heading: "Change password" + border-t
  Two-column form rows:
  - Row: "Current password" / Input type=password
  - Row: "New password" / Input type=password
    - Helper text: "Must be at least 8 characters"
  - Row: "Confirm new password" / Input type=password
  - Save button (right-aligned, appears when any field has value)
Data source: PUT /api/v1/profile/password
Actions:
  - "Update password" → PUT /api/v1/profile/password { currentPassword, newPassword }
  - Error: "Current password is incorrect" (inline, text-danger)
Empty state: n/a
Loading state: Button spinner

---

SECTION: Account Actions
Position: scrollable (settings content, below password)
Component(s): Button, Card (flat, danger border)
Content:
  Section heading: "Account" + border-t
  Two-column form rows:
  - Row: "Export your data" / Helper: "Download a copy of all your data"
    - Button: "Request data export" (variant=secondary, size=sm) — calls POST /api/v1/profile/export-data
    - Success state: "Export requested. You'll receive an email when it's ready." (text-sm text-success)
  - Row: "Delete account" / Helper: "Permanently delete your account and all data. This cannot be undone."
    - Button: "Delete account" (variant=danger, size=sm) — opens confirmation modal
Data source: POST /api/v1/profile/export-data, POST /api/v1/profile/request-deletion
Actions:
  - "Request data export" → POST /api/v1/profile/export-data, shows success message
  - "Delete account" → Modal: "Delete your account?" / "Enter your password to confirm. Your account will be scheduled for deletion in 7 days." / Password input / "Delete account" (danger) + "Cancel"
Empty state: n/a
Loading state: Button spinners

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR:
Two-column form rows stack to single column on mobile. Settings left nav becomes a Select dropdown at top of page on mobile.

---

--- PAGE: AI Settings
Route: /dashboard/settings/ai
File: apps/web/app/dashboard/settings/ai/page.tsx
Module: 1.2.3 — UserProfile
Sprint: Sprint 2
Layout: Settings Page Pattern (DOC13 §5.3) within Dashboard Shell
Auth: Requires login
Stitch: ai_settings_updated/ (supersedes ai_settings/)
---

PURPOSE: Allow the user to configure their preferred AI provider, enter their own API keys, and set sound notification preferences.

NAVIGATION:
  Breadcrumb: "Dashboard > Settings > AI Settings"
  Back link: none
  Page tabs: Profile | AI Settings (active) | Notifications

---

SECTION: AI Provider Settings
Position: scrollable (settings content area)
Component(s): Select, Input, Switch, Button
Content:
  Section heading: "AI provider" + border-t
  Two-column form rows:
  - Row: "Preferred provider" / Select: "Platform default" | "OpenAI" | "Anthropic" | "DeepSeek" | "Grok" | "ZhipuAI"
    - Helper text: "The AI model used to build your websites"
  - Row: "Preferred model" / Select — each option shows model name + credit cost badge inline:
    OpenAI: "gpt-4o — 10 credits" | "gpt-4o-mini — 3 credits" | "o1-preview — 20 credits"
    Anthropic: "claude-opus-4-5 — 20 credits" | "claude-sonnet-4-5 — 8 credits" | "claude-haiku-4-5 — 3 credits"
    DeepSeek: "deepseek-chat — 2 credits"
    Grok: "grok-2 — 5 credits"
    ZhipuAI: "glm-4 — 3 credits"
    (credit values come from aiProvider.modelPricing in DB)
    - Helper text: "More capable models produce better results but use more credits"
  - Row: "Use your own API key" / Switch (toggle)
    - Helper text: "When enabled, builds use your API key and don't consume platform credits"
    - Shown only if plan.allowUserAiApiKey=true; otherwise: "Available on Pro and above. Upgrade to use your own API key."
  API key fields (shown when "Use your own API key" is enabled):
  - Row: "OpenAI API key" / Input type=password, placeholder="sk-...", value shown as "••••••••" if key exists
    - Helper text: "Your key is encrypted and never shared"
    - Status: "Key saved" (text-success, CheckCircle icon) if hasOpenaiKey=true
  - Row: "Anthropic API key" / Input type=password, placeholder="sk-ant-..."
    - Status: "Key saved" if hasAnthropicKey=true
  - Row: "DeepSeek API key" / Input type=password, placeholder="sk-..."
    - Status: "Key saved" if hasDeepseekKey=true
  - Row: "Grok API key" / Input type=password, placeholder="xai-..."
    - Status: "Key saved" if hasGrokKey=true
  - Row: "ZhipuAI API key" / Input type=password, placeholder="sk-..."
    - Status: "Key saved" if hasZhipuKey=true
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/profile/ai-settings, PUT /api/v1/profile/ai-settings
Actions:
  - "Save changes" → PUT /api/v1/profile/ai-settings (encrypts keys server-side)
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: Sound Notifications
Position: scrollable (settings content, below AI provider)
Component(s): Switch, Select, Input (range)
Content:
  Section heading: "Sound notifications" + border-t
  Two-column form rows:
  - Row: "Enable sounds" / Switch toggle
    - Helper text: "Play a sound when your build completes or fails"
  - Row: "Sound style" / Select: "Subtle" | "Classic" | "Playful" (shown when sounds enabled)
    - Helper text: "Choose the notification sound style"
  - Row: "Volume" / Range input 0–100 (shown when sounds enabled)
    - Helper text: "Adjust notification volume"
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/profile/ai-settings (soundsEnabled, soundStyle, soundVolume), PUT /api/v1/profile/ai-settings
Actions:
  - "Save changes" → PUT /api/v1/profile/ai-settings
Empty state: n/a
Loading state: Skeleton form fields

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR: Same as /dashboard/settings.

---

--- PAGE: Notification Preferences
Route: /dashboard/settings/notifications
File: apps/web/app/dashboard/settings/notifications/page.tsx
Module: 1.6.3 — InAppNotifications
Sprint: Sprint 6
Layout: Settings Page Pattern (DOC13 §5.3) within Dashboard Shell
Auth: Requires login
Stitch: notifications/
---

PURPOSE: Allow the user to view their notification history and manage notification preferences.

NAVIGATION:
  Breadcrumb: "Dashboard > Settings > Notifications"
  Back link: none
  Page tabs: Profile | AI Settings | Notifications (active)

---

SECTION: Notification History
Position: scrollable (settings content area)
Component(s): DataTable (simplified)
Content:
  - Section heading: "Recent notifications" + border-t
  - "Mark all as read" button (variant=ghost, size=sm, right-aligned, shown when unreadCount > 0)
  Table rows (each notification):
  - Unread indicator: blue dot (6px, bg-blue-500, left of row)
  - Icon: based on notification type (Bell, CheckCircle, AlertCircle, DollarSign, etc.)
  - Title (text-sm font-medium text-primary)
  - Body (text-sm text-secondary, truncated to 1 line)
  - Time (text-xs text-tertiary, relative: "2 hours ago")
  - Delete button (X icon, visible on hover)
Data source: GET /api/v1/profile/notifications?page=1&perPage=20
Actions:
  - "Mark all as read" → POST /api/v1/profile/notifications/read (no ids = mark all)
  - Click notification → marks as read, navigates to relevant page if applicable
  - Delete → DELETE /api/v1/profile/notifications/:id
  - Pagination: standard
Empty state:
  - Icon: Bell (48px, text-tertiary)
  - Title: "You're all caught up"
  - Description: "Notifications will appear here when something needs your attention."
Loading state: 5 skeleton notification rows

---

FIRST-TIME USER EXPERIENCE: Empty state shown.

RESPONSIVE BEHAVIOR: Full-width on all screen sizes. Notification rows stack naturally.

---

# GROUP 3 — ADMIN PANEL

---

--- PAGE: Admin Overview
Route: /admin
File: apps/web/app/admin/page.tsx
Module: 1.2.4 — AdminScaffold
Sprint: Sprint 2
Layout: Admin Shell (DOC13 §5.2)
Auth: Requires admin
Stitch: admin_overview_with_analytics/ (supersedes admin_overview/)
---

PURPOSE: Give the admin a real-time snapshot of platform health — user growth, revenue, build activity, and credit consumption.

NAVIGATION:
  Breadcrumb: "Admin > Overview"
  Back link: none
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): none
Content:
  - Page title: "Overview" (text-xl font-bold)
  - Last updated: "Updated just now" (text-sm text-tertiary, right-aligned)
Data source: none
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Stats Cards Grid
Position: scrollable (p-6)
Component(s): StatsCard (4-column grid, DOC13 §5.5)
Content:
  Card 1 — Total Users:
  - Icon: Users (20px, bg-info, text-brand)
  - Label: "Total users"
  - Value: N (integer, formatted with commas)
  - Trend: "+X this week" (text-success if positive)

  Card 2 — Active Subscriptions:
  - Icon: CreditCard (20px, bg-success, text-emerald-600)
  - Label: "Active subscriptions"
  - Value: N
  - Trend: "+X this month"

  Card 3 — Monthly Recurring Revenue:
  - Icon: DollarSign (20px, bg-success, text-emerald-600)
  - Label: "MRR"
  - Value: "$X,XXX.XX" (formatted currency)
  - Trend: "+X% vs last month"

  Card 4 — Builds Today:
  - Icon: Zap (20px, bg-info, text-brand)
  - Label: "Builds today"
  - Value: N
  - Subtext: "X credits used today" (text-xs text-tertiary)
Data source: GET /api/v1/admin/stats/overview (returns totalUsers, activeSubscriptions, mrr, buildsToday, creditsUsedToday, newUsersThisWeek)
Actions: none
Empty state: All values show "0"
Loading state: 4 skeleton stat cards

---

SECTION: Recent Activity Feed
Position: scrollable (p-6 pt-0, two-column layout: activity feed left, quick stats right)
Component(s): Card (default)
Content:
  Left card — "Recent activity" (flex-1):
  Activity feed items (most recent first, max 10):
  - New user registration: UserPlus icon (text-brand) + "[Name] created an account" + relative time
  - New subscription: CreditCard icon (text-success) + "[Name] subscribed to [Plan]" + relative time
  - Build completed: Zap icon (text-brand) + "[Name] completed a build" + relative time
  - Bank transfer pending: Building2 icon (text-warning) + "Bank transfer pending from [Name]" + relative time + "Review" link → /admin/transactions
  - Subscription expired: AlertCircle icon (text-danger) + "[Name]'s subscription expired" + relative time

  Right card — "Quick stats" (w-[280px]):
  - "New users this week": N (text-2xl font-bold)
  - "Credits used today": N (text-2xl font-bold)
  - "Pending bank transfers": N (text-2xl font-bold, text-warning if > 0) + "Review" link → /admin/transactions
  - "Failed builds today": N (text-2xl font-bold, text-danger if > 0)
Data source: GET /api/v1/admin/stats/overview
Actions:
  - "Review" link → /admin/transactions
Empty state: "No recent activity" (text-sm text-tertiary, centered in card)
Loading state: 5 skeleton activity rows

---

SECTION: Revenue & Activity Charts
Position: scrollable (p-6 pt-0)
Component(s): Card (default)
Content:
  Period toggle (top-right of section): "7d" | "30d" | "90d" (default: 30d) — re-fetches charts with `?days=` param on change

  Two-column chart layout:
  Left card — "Revenue":
  - Line chart (recharts or similar): x-axis = date, y-axis = daily revenue ($)
  - Data points: dailyRevenue[] from stats endpoint
  - Tooltip: "$X.XX on [date]"
  - Empty state: "No revenue data yet" (text-sm text-tertiary, centered)

  Right card — "Builds":
  - Bar chart: x-axis = date, y-axis = build count
  - Data points: dailyBuilds[] from stats endpoint
  - Tooltip: "X builds on [date]"
  - Empty state: "No build data yet" (text-sm text-tertiary, centered)
Data source: GET /api/v1/admin/stats/overview?days=7|30|90 (dailyRevenue[], dailyBuilds[])
Actions:
  - Period toggle: switches between 7d / 30d / 90d; re-fetches data with updated `?days=` query param
Empty state: Charts show empty state messages
Loading state: Skeleton chart areas (h-[200px] rounded-lg animated pulse)

---

FIRST-TIME USER EXPERIENCE: All stats show 0. Activity feed shows empty state. Charts show empty state.

RESPONSIVE BEHAVIOR:
Stats grid: 2 columns on tablet, 1 on mobile. Two-column layout stacks to single column on tablet and below.


--- PAGE: Admin Users
Route: /admin/users
File: apps/web/app/admin/users/page.tsx
Module: 1.2.5 — AdminUsers
Sprint: Sprint 2
Layout: Admin Shell (DOC13 §5.2) + Data List Page Pattern (DOC13 §5.4)
Auth: Requires admin
Stitch: admin_users/
---

PURPOSE: List all registered users with search, filter, and individual row actions.

NAVIGATION:
  Breadcrumb: "Admin > Users"
  Back link: none
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): Button
Content:
  - Page title: "Users" (text-xl font-bold)
  - Button: "Add user" (variant=primary, size=md, UserPlus icon) — opens AddUserModal
Data source: none
Actions:
  - "Add user" → opens Dialog (md): "Add user" / Name, Email, Password, Role (Select: user|admin), Plan (Select) / "Create user" (primary) + "Cancel"
Empty state: n/a
Loading state: n/a

---

SECTION: Filter Bar
Position: scrollable (px-6 py-3, border-b, bg-surface)
Component(s): Input, Select
Content:
  - Search input (w-[280px], placeholder="Search by name or email...")
  - Select: "All roles" | "Admin" | "User"
  - Select: "All statuses" | "Active" | "Suspended" | "Banned"
  - Select: "All plans" | [plan names from DB]
  - Result count: "X users" (text-sm text-tertiary, ml-auto)
Data source: GET /api/v1/admin/users?search=&role=&status=&planId=
Actions: Each filter updates the table query
Empty state: n/a
Loading state: n/a

---

SECTION: Users DataTable
Position: scrollable (full width)
Component(s): DataTable, UserActionsMenu, Badge, Avatar
Content:
  Table columns:
  - User (Avatar 32px + name text-sm font-medium + email text-xs text-tertiary)
  - Role badge: "Admin" (info) | "User" (default)
  - Status badge: "Active" (success) | "Suspended" (warning) | "Banned" (danger)
  - Plan (text-sm, plan name)
  - Build credits (text-sm, integer)
  - Joined (text-sm text-tertiary, formatted date)
  - Actions (UserActionsMenu, visible on row hover):
    - "View details" → /admin/users/[id]
    - "Edit" → opens EditUserModal (name, email, role, status, planId, buildCredits)
    - "Adjust credits" → opens AdjustCreditsModal (amount input + reason textarea)
    - "Impersonate" → POST /api/v1/admin/users/:id/impersonate → logs in as user
    - Separator
    - "Suspend" (text-warning) → POST /api/v1/admin/users/:id/suspend (confirm modal)
    - "Ban" (text-danger) → sets status=banned (confirm modal)
Data source: GET /api/v1/admin/users?page=1&perPage=25
Actions: All row actions as described above
Empty state:
  - Icon: Users (48px, text-tertiary)
  - Title: "No users found"
  - Description: "Try adjusting your search or filter criteria."
Loading state: 8 skeleton table rows

---

FIRST-TIME USER EXPERIENCE: Only the seeded admin user exists.

RESPONSIVE BEHAVIOR:
Table scrolls horizontally on mobile. Role, Plan, and Credits columns hidden on mobile. Only User, Status, and Actions visible.

---

--- PAGE: Admin User Detail
Route: /admin/users/[id]
File: apps/web/app/admin/users/[id]/page.tsx
Module: 1.2.5 — AdminUsers
Sprint: Sprint 2
Layout: Admin Shell (DOC13 §5.2)
Auth: Requires admin
Stitch: admin_user_detail/
---

PURPOSE: View and edit a specific user's full profile, subscription history, credit history, and audit log.

NAVIGATION:
  Breadcrumb: "Admin > Users > [User Name]"
  Back link: "← Back to users" → /admin/users
  Page tabs: Profile | Subscriptions | Credits | Audit Log

---

SECTION: User Profile Header
Position: scrollable (p-6)
Component(s): Avatar, Badge, Button
Content:
  - Avatar (64px, rounded-full)
  - User name (text-2xl font-bold)
  - Email (text-sm text-secondary)
  - Role badge + Status badge
  - Plan badge (e.g. "Pro")
  - Joined date: "Member since January 15, 2026" (text-sm text-tertiary)
  - Action buttons (right-aligned):
    - "Edit user" (variant=secondary, size=sm) → opens EditUserModal
    - "Impersonate" (variant=ghost, size=sm, UserCheck icon) → POST impersonate
    - "Suspend" (variant=danger, size=sm) or "Activate" (variant=secondary) depending on status
Data source: GET /api/v1/admin/users/:id (via PUT /api/v1/admin/users/:id)
Actions: As described
Empty state: n/a
Loading state: Skeleton header

---

SECTION: Profile Tab — Edit Form
Position: scrollable (max-w-2xl, p-6)
Component(s): Input, Select, Button
Content:
  Two-column form rows:
  - Row: "Full name" / Input, pre-filled
  - Row: "Email address" / Input type=email, pre-filled
  - Row: "Role" / Select: "User" | "Admin"
  - Row: "Status" / Select: "Active" | "Suspended" | "Banned"
  - Row: "Plan" / Select: [all plan names]
  - Row: "Build credits" / Input type=number, pre-filled
    - Helper text: "Current credit balance. Use 'Adjust credits' for tracked adjustments."
  - Save button (right-aligned, appears when dirty)
Data source: PUT /api/v1/admin/users/:id
Actions: "Save changes" → PUT /api/v1/admin/users/:id
Empty state: n/a
Loading state: Skeleton form

---

SECTION: Subscriptions Tab
Position: scrollable (p-6)
Component(s): DataTable (simplified)
Content:
  Table columns:
  - Plan (text-sm font-medium)
  - Status badge: "Active" (success) | "Expired" (danger) | "Cancelled" (warning) | "Pending" (info)
  - Amount (text-sm, "$X.XX/month")
  - Gateway (text-sm text-tertiary, "Stripe" | "PayPal" | "Bank Transfer")
  - Started (text-sm text-tertiary)
  - Renewal / Expiry (text-sm text-tertiary)
  - Actions: "Extend" (opens date picker modal) | "Cancel" (confirm modal)
Data source: GET /api/v1/admin/subscriptions?userId=:id
Actions: Extend/Cancel subscription
Empty state: "No subscriptions" (text-sm text-tertiary, centered)
Loading state: 2 skeleton rows

---

SECTION: Credits Tab
Position: scrollable (p-6)
Component(s): Button, DataTable (simplified)
Content:
  - "Adjust credits" button (variant=primary, size=sm, top-right) → opens AdjustCreditsModal
  AdjustCreditsModal:
  - Input: "Amount" (number, positive to add, negative to deduct)
  - Textarea: "Reason" (required, e.g. "Compensation for failed build")
  - "Apply adjustment" (primary) + "Cancel"
  Credit history table:
  - Date, Amount (+N or -N), Reason, Balance after
Data source: GET /api/v1/admin/users/:id (buildCredits), POST /api/v1/admin/users/:id/build-credits/adjust
Actions: "Adjust credits" → modal → POST adjust
Empty state: "No credit adjustments" (text-sm text-tertiary)
Loading state: Skeleton rows

---

SECTION: Audit Log Tab
Position: scrollable (p-6)
Component(s): DataTable (simplified)
Content:
  Table columns:
  - Action (text-sm font-medium, e.g. "impersonate", "suspend", "credits_adjust")
  - Performed by (text-sm, admin name)
  - Details (text-sm text-tertiary, JSON summary)
  - Date (text-sm text-tertiary)
Data source: GET /api/v1/admin/users/:id (audit logs for this user)
Actions: none
Empty state: "No audit events" (text-sm text-tertiary)
Loading state: Skeleton rows

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR: Tabs become a Select dropdown on mobile. Two-column form rows stack on mobile.


--- PAGE: Admin Plans
Route: /admin/plans
File: apps/web/app/admin/plans/page.tsx
Module: 1.3.1 — AdminPlans
Sprint: Sprint 3
Layout: Admin Shell (DOC13 §5.2)
Auth: Requires admin
Stitch: admin_plans/
---

PURPOSE: Create, edit, reorder, and delete subscription plans with all their limits and features.

NAVIGATION:
  Breadcrumb: "Admin > Plans"
  Back link: none
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): Button
Content:
  - Page title: "Plans" (text-xl font-bold)
  - Button: "Add plan" (variant=primary, size=md, Plus icon) → opens PlanForm modal
Data source: none
Actions: "Add plan" → opens Dialog (lg) with PlanForm
Empty state: n/a
Loading state: n/a

---

SECTION: Plans Grid
Position: scrollable (p-6)
Component(s): PlanForm (in modal), Card (default)
Content:
  Drag-to-reorder grid (3 columns desktop, 2 tablet, 1 mobile):
  Each plan card shows:
  - Drag handle (GripVertical icon, left edge, cursor-grab)
  - Plan name (text-xl font-bold)
  - "Most popular" badge (info, shown if isPopular=true)
  - Price: "$X/month" or "$X/year" or "Free"
  - Billing period badge: "Monthly" | "Yearly" | "Lifetime"
  - Limits summary:
    - Build credits: "X/month" or "Unlimited"
    - Max projects: "X" or "Unlimited"
    - Subdomains: CheckCircle (success) or X (danger)
    - Custom domains: CheckCircle or X
    - Firebase: CheckCircle or X
    - File storage: CheckCircle or X
    - Own API key: CheckCircle or X
  - Features list (first 3 features, "+ N more" if >3)
  - Active subscribers count: "X active subscribers" (text-xs text-tertiary)
  - Action buttons (bottom of card):
    - "Edit" (variant=secondary, size=sm) → opens PlanForm modal pre-filled
    - "Delete" (variant=ghost, size=sm, text-danger) → confirm modal (blocked if active subscribers > 0)
Data source: GET /api/v1/admin/plans (all plans including inactive)
Actions:
  - Drag to reorder → PUT /api/v1/admin/plans/reorder { ids: [...] }
  - "Edit" → PlanForm modal → PUT /api/v1/admin/plans/:id
  - "Delete" → confirm modal → DELETE /api/v1/admin/plans/:id
Empty state:
  - Icon: CreditCard (48px, text-tertiary)
  - Title: "No plans yet"
  - Description: "Create your first plan to start accepting subscriptions."
  - CTA: "Add plan" (variant=primary)
Loading state: 3 skeleton plan cards

---

SECTION: PlanForm Modal (shared for create/edit)
Position: overlay (Dialog, size=lg)
Component(s): PlanForm, Input, Select, Switch, Textarea
Content:
  Modal title: "Create plan" or "Edit plan"
  Form fields (two-column layout):
  - "Plan name" / Input, required
  - "Slug" / Input, auto-generated from name, editable
  - "Description" / Textarea
  - "Price" / Input type=number (step=0.01)
  - "Billing period" / Select: Monthly | Yearly | Lifetime
  - "Sort order" / Input type=number
  - "Mark as popular" / Switch
  - "Active" / Switch
  Limits section:
  - "Monthly build credits" / Input type=number (-1 for unlimited)
  - "Max projects" / Input type=number (empty for unlimited)
  - "Enable subdomains" / Switch
  - "Enable custom domains" / Switch
  - "Enable Firebase" / Switch
  - "Enable file storage" / Switch
  - "Allow own AI API key" / Switch
  Features section:
  - Dynamic list: each feature is a text input + remove button
  - "Add feature" button (variant=ghost, size=sm, Plus icon)
  Footer: "Cancel" (ghost) + "Save plan" (primary)
Data source: POST /api/v1/admin/plans or PUT /api/v1/admin/plans/:id
Actions: "Save plan" → create or update
Empty state: n/a
Loading state: Button spinner

---

FIRST-TIME USER EXPERIENCE: Seeded plans (Free + Pro) are shown.

RESPONSIVE BEHAVIOR: Grid stacks to single column on mobile. PlanForm modal is full-screen on mobile.

---

--- PAGE: Admin AI Builders
Route: /admin/ai-builders
File: apps/web/app/admin/ai-builders/page.tsx
Module: 1.4.11 — AdminAiConfig
Sprint: Sprint 4
Layout: Admin Shell (DOC13 §5.2)
Auth: Requires admin
Stitch: admin_ai_builders/
---

PURPOSE: Register and manage AI service instances (builders) that process build requests.

NAVIGATION:
  Breadcrumb: "Admin > AI Builders"
  Back link: none
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): Button
Content:
  - Page title: "AI Builders" (text-xl font-bold)
  - Button: "Add builder" (variant=primary, size=md, Plus icon) → opens AddBuilderModal
Data source: none
Actions: "Add builder" → Dialog (md)
Empty state: n/a
Loading state: n/a

---

SECTION: Builders List
Position: scrollable (p-6)
Component(s): Card (default), Badge
Content:
  Each builder card:
  - Builder name (text-base font-semibold)
  - Status badge: "Active" (success) | "Inactive" (default)
  - Service URL (text-sm font-mono text-tertiary, e.g. "http://ai-service:4001")
  - Max iterations: "Max X iterations per build" (text-sm text-secondary)
  - Server key: "••••••••" (masked, never shown) + "Regenerate" link (text-xs text-link)
  - Last used: "Last used 2 hours ago" (text-xs text-tertiary)
  - Action buttons:
    - "Edit" (variant=secondary, size=sm)
    - "Deactivate" / "Activate" (variant=ghost, size=sm)
    - "Delete" (variant=ghost, size=sm, text-danger)
Data source: GET /api/v1/admin/builders
Actions: Edit/Activate/Deactivate/Delete
Empty state:
  - Icon: Server (48px, text-tertiary)
  - Title: "No builders configured"
  - Description: "Add an AI builder service to start processing build requests."
  - CTA: "Add builder" (variant=primary)
Loading state: 2 skeleton cards

---

FIRST-TIME USER EXPERIENCE: Seeded default builder shown.

RESPONSIVE BEHAVIOR: Cards stack to single column on mobile.

---

--- PAGE: Admin AI Providers
Route: /admin/ai-providers
File: apps/web/app/admin/ai-providers/page.tsx
Module: 1.4.11 — AdminAiConfig
Sprint: Sprint 4
Layout: Admin Shell (DOC13 §5.2)
Auth: Requires admin
Stitch: admin_ai_providers/
---

PURPOSE: Configure AI provider credentials (API keys) that the platform uses for builds when users don't supply their own keys.

NAVIGATION:
  Breadcrumb: "Admin > AI Providers"
  Back link: none
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): Button
Content:
  - Page title: "AI Providers" (text-xl font-bold)
  - Button: "Add provider" (variant=primary, size=md, Plus icon) → opens AddProviderModal
Data source: none
Actions: "Add provider" → Dialog (md)
Empty state: n/a
Loading state: n/a

---

SECTION: Providers List
Position: scrollable (p-6)
Component(s): Card (default), Badge, Button
Content:
  Each provider card:
  - Provider name (text-base font-semibold, e.g. "OpenAI", "Anthropic", "DeepSeek")
  - Provider type badge (default variant)
  - Status badge: "Active" (success) | "Inactive" (default)
  - API key: "••••••••" (masked) + "Update key" link
  - Base URL (text-sm font-mono text-tertiary, shown for custom providers)
  - Default model (text-sm text-secondary, e.g. "claude-3-5-sonnet-20241022")
  - "Test connection" button (variant=secondary, size=sm, Zap icon):
    - Loading: spinner + "Testing..."
    - Success: CheckCircle (text-success) + "Connected — 342ms"
    - Failure: XCircle (text-danger) + "Failed: Invalid API key"
  - Action buttons: "Edit" | "Deactivate"/"Activate" | "Delete"
Data source: GET /api/v1/admin/ai-providers
Actions:
  - "Test connection" → POST /api/v1/admin/ai-providers/:id/test
  - Edit/Activate/Deactivate/Delete
Empty state:
  - Icon: Brain (48px, text-tertiary)
  - Title: "No AI providers configured"
  - Description: "Add at least one AI provider to enable website building."
  - CTA: "Add provider" (variant=primary)
Loading state: 2 skeleton cards

---

FIRST-TIME USER EXPERIENCE: Seeded providers shown (OpenAI, Anthropic).

RESPONSIVE BEHAVIOR: Cards stack to single column on mobile.

---

--- PAGE: Admin Subscriptions
Route: /admin/subscriptions
File: apps/web/app/admin/subscriptions/page.tsx
Module: 1.3.5 — BankTransferPayments
Sprint: Sprint 3
Layout: Admin Shell (DOC13 §5.2) + Data List Page Pattern (DOC13 §5.4)
Auth: Requires admin
Stitch: admin_subscriptions/
---

PURPOSE: View and manage all user subscriptions — extend, cancel, or add admin notes.

NAVIGATION:
  Breadcrumb: "Admin > Subscriptions"
  Back link: none
  Page tabs: none

---

SECTION: Filter Bar
Position: scrollable (px-6 py-3, border-b)
Component(s): Input, Select
Content:
  - Search (placeholder="Search by user name or email...")
  - Select: "All statuses" | "Active" | "Pending" | "Expired" | "Cancelled"
  - Select: "All plans" | [plan names]
  - Select: "All gateways" | "Stripe" | "PayPal" | "Bank Transfer" | "Referral Credits"
  - Result count (ml-auto)
Data source: GET /api/v1/admin/subscriptions?search=&status=&planId=&gateway=
Actions: Filters update table
Empty state: n/a
Loading state: n/a

---

SECTION: Subscriptions DataTable
Position: scrollable (full width)
Component(s): DataTable, Badge
Content:
  Table columns:
  - User (Avatar 32px + name + email)
  - Plan (text-sm font-medium)
  - Status badge: Active (success) | Pending (info) | Expired (danger) | Cancelled (warning)
  - Gateway (text-sm text-tertiary)
  - Amount (text-sm, "$X.XX")
  - Started (text-sm text-tertiary)
  - Renewal / Expiry (text-sm text-tertiary)
  - Actions (visible on hover):
    - "Extend" → opens date picker modal → PUT /api/v1/admin/subscriptions/:id { renewalAt }
    - "Cancel" → confirm modal → PUT /api/v1/admin/subscriptions/:id { status: 'cancelled' }
    - "Add note" → textarea modal → PUT /api/v1/admin/subscriptions/:id { adminNotes }
Data source: GET /api/v1/admin/subscriptions?page=1&perPage=25
Actions: Extend/Cancel/Add note
Empty state:
  - Icon: CreditCard (48px, text-tertiary)
  - Title: "No subscriptions yet"
  - Description: "Subscriptions will appear here once users subscribe to a plan."
Loading state: 6 skeleton rows

---

FIRST-TIME USER EXPERIENCE: Empty state shown.

RESPONSIVE BEHAVIOR: Table scrolls horizontally on mobile. Amount, Gateway columns hidden on mobile.


--- PAGE: Admin Transactions
Route: /admin/transactions
File: apps/web/app/admin/transactions/page.tsx
Module: 1.3.5 — BankTransferPayments
Sprint: Sprint 3
Layout: Admin Shell (DOC13 §5.2) + Data List Page Pattern (DOC13 §5.4)
Auth: Requires admin
Stitch: admin_transactions/
---

PURPOSE: View all payment transactions and approve or reject pending bank transfers.

NAVIGATION:
  Breadcrumb: "Admin > Transactions"
  Back link: none
  Page tabs: none

---

SECTION: Pending Bank Transfers Banner
Position: scrollable (p-6 pb-0, shown when pending bank transfers exist)
Component(s): Card (flat, amber border)
Content:
  - AlertCircle icon (text-warning) + "X bank transfer(s) awaiting approval" (text-sm font-medium)
  - "Review pending" button (variant=primary, size=sm) — scrolls to pending transfers in table or applies filter
Data source: GET /api/v1/admin/transactions?status=pending&gateway=bank_transfer
Actions: "Review pending" → applies filter to show only pending bank transfers
Empty state: Banner hidden when no pending transfers
Loading state: n/a

---

SECTION: Filter Bar
Position: scrollable (px-6 py-3, border-b)
Component(s): Input, Select
Content:
  - Search (placeholder="Search by user name or reference...")
  - Select: "All statuses" | "Pending" | "Completed" | "Failed" | "Refunded"
  - Select: "All gateways" | "Stripe" | "PayPal" | "Bank Transfer" | "Referral Credits"
  - Date range picker (from/to)
  - Result count (ml-auto)
Data source: GET /api/v1/admin/transactions?search=&status=&gateway=
Actions: Filters update table
Empty state: n/a
Loading state: n/a

---

SECTION: Transactions DataTable
Position: scrollable (full width)
Component(s): DataTable, Badge
Content:
  Table columns:
  - User (Avatar 32px + name + email)
  - Reference (text-xs font-mono text-tertiary, transaction ID)
  - Description (text-sm, e.g. "Pro Plan — Monthly", "Bank Transfer — Pro Plan")
  - Gateway (text-sm text-tertiary)
  - Amount (text-sm font-medium, "$X.XX")
  - Status badge: Completed (success) | Pending (warning) | Failed (danger) | Refunded (info)
  - Date (text-sm text-tertiary)
  - Actions (visible on hover):
    - "Download invoice" (Download icon) → GET /api/v1/billing/invoice/:id → PDF
    - For pending bank transfers only:
      - "Approve" (CheckCircle icon, text-success) → confirm modal → POST /api/v1/admin/transactions/:id/approve
      - "Reject" (XCircle icon, text-danger) → modal with reason textarea → POST /api/v1/admin/transactions/:id/reject
Data source: GET /api/v1/admin/transactions?page=1&perPage=25
Actions: Download invoice, Approve/Reject bank transfers
Empty state:
  - Icon: Receipt (48px, text-tertiary)
  - Title: "No transactions yet"
  - Description: "Payments will appear here once users subscribe."
Loading state: 6 skeleton rows

---

FIRST-TIME USER EXPERIENCE: Empty state shown.

RESPONSIVE BEHAVIOR: Table scrolls horizontally on mobile. Reference and Gateway columns hidden on mobile.

---

--- PAGE: Admin Plugins
Route: /admin/plugins
File: apps/web/app/admin/plugins/page.tsx
Module: 1.3.2 — PluginSystem
Sprint: Sprint 3
Layout: Admin Shell (DOC13 §5.2)
Auth: Requires admin
Stitch: admin_plugins/
---

PURPOSE: Activate, deactivate, and configure payment gateway plugins (Stripe, PayPal, Bank Transfer).

NAVIGATION:
  Breadcrumb: "Admin > Plugins"
  Back link: none
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): none
Content:
  - Page title: "Plugins" (text-xl font-bold)
  - Subheading: "Manage payment gateways and integrations" (text-sm text-secondary)
Data source: none
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Plugin Cards Grid
Position: scrollable (p-6)
Component(s): Card (default), PluginConfigModal, Badge, Switch
Content:
  Each plugin card:
  - Plugin icon (32px, provider logo or generic Puzzle icon)
  - Plugin name (text-base font-semibold, e.g. "Stripe", "PayPal", "Bank Transfer")
  - Plugin description (text-sm text-secondary, e.g. "Accept credit and debit card payments via Stripe Checkout")
  - Status toggle (Switch): Active / Inactive
  - Configuration status:
    - "Configured" (text-success, CheckCircle icon) if all required fields are set
    - "Not configured" (text-warning, AlertCircle icon) if required fields are missing
  - "Configure" button (variant=secondary, size=sm, Settings icon) → opens PluginConfigModal
  PluginConfigModal (Dialog, size=md):
  - Modal title: "Configure [Plugin Name]"
  - Dynamic form fields from plugin.getConfigSchema():
    Stripe fields:
    - "Secret key" / Input type=password, placeholder="sk_live_..." or "sk_test_..."
    - "Publishable key" / Input type=text, placeholder="pk_live_..."
    - "Webhook secret" / Input type=password, placeholder="whsec_..."
    PayPal fields:
    - "Client ID" / Input type=text
    - "Client secret" / Input type=password
    - "Mode" / Select: "Sandbox" | "Live"
    Bank Transfer fields:
    - "Bank name" / Input type=text, placeholder="First National Bank"
    - "Account name" / Input type=text, placeholder="WebSwiftAI Ltd"
    - "Account number" / Input type=text
    - "Routing number" / Input type=text
    - "SWIFT/BIC" / Input type=text (optional)
    - "Payment instructions" / Textarea, placeholder="Please include your reference number..."
  - Footer: "Cancel" (ghost) + "Save configuration" (primary)
Data source: GET /api/v1/admin/plugins, PUT /api/v1/admin/plugins/:slug/config
Actions:
  - Status toggle → POST /api/v1/admin/plugins/:slug/activate or /deactivate
  - "Configure" → PluginConfigModal → PUT /api/v1/admin/plugins/:slug/config
Empty state: n/a (plugins are always seeded — 3 records always exist)
Loading state: 3 skeleton plugin cards

---

FIRST-TIME USER EXPERIENCE: All 3 plugins shown as inactive and unconfigured.

RESPONSIVE BEHAVIOR: Cards stack to single column on mobile.

---

--- PAGE: Admin Templates
Route: /admin/templates
File: apps/web/app/admin/templates/page.tsx
Module: 1.4.11 — AdminAiConfig
Sprint: Sprint 4
Layout: Admin Shell (DOC13 §5.2)
Auth: Requires admin
Stitch: admin_templates/
---

PURPOSE: Create, edit, and manage starter templates that users can select when creating new projects.

NAVIGATION:
  Breadcrumb: "Admin > Templates"
  Back link: none
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): Button
Content:
  - Page title: "Templates" (text-xl font-bold)
  - Button: "Add template" (variant=primary, size=md, Plus icon) → opens AddTemplateModal
Data source: none
Actions: "Add template" → Dialog (lg)
Empty state: n/a
Loading state: n/a

---

SECTION: Templates Grid
Position: scrollable (p-6)
Component(s): Card (default), Badge
Content:
  Each template card:
  - Thumbnail (aspect-video, rounded-lg, bg-surface-raised if no thumbnail)
  - Template name (text-base font-semibold)
  - Description (text-sm text-secondary, truncated to 2 lines)
  - Plan assignment badges (e.g. "Free", "Pro", "Enterprise") — plans this template is available on
  - Active badge: "Active" (success) | "Inactive" (default)
  - Action buttons (bottom of card):
    - "Edit" (variant=secondary, size=sm) → opens EditTemplateModal
    - "Delete" (variant=ghost, size=sm, text-danger) → confirm modal
Data source: GET /api/v1/admin/templates
Actions: Edit/Delete templates
Empty state:
  - Icon: LayoutTemplate (48px, text-tertiary)
  - Title: "No templates yet"
  - Description: "Add starter templates so users can kick off their projects faster."
  - CTA: "Add template" (variant=primary)
Loading state: 6 skeleton template cards

---

FIRST-TIME USER EXPERIENCE: Seeded templates shown.

RESPONSIVE BEHAVIOR: Grid: 3 columns desktop, 2 tablet, 1 mobile.

---

--- PAGE: Admin Languages
Route: /admin/languages
File: apps/web/app/admin/languages/page.tsx
Module: 1.6.5 — MultiLanguage
Sprint: Sprint 6
Layout: Admin Shell (DOC13 §5.2)
Auth: Requires admin
Stitch: admin_languages/
---

PURPOSE: Enable or disable languages available to users in the language switcher.

NAVIGATION:
  Breadcrumb: "Admin > Languages"
  Back link: none
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): none
Content:
  - Page title: "Languages" (text-xl font-bold)
  - Subheading: "Control which languages are available to users" (text-sm text-secondary)
Data source: none
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Languages Table
Position: scrollable (p-6)
Component(s): DataTable (simplified), Switch
Content:
  Table columns:
  - Flag emoji + Language name (text-sm font-medium)
  - Code (text-xs font-mono text-tertiary, e.g. "en", "es", "ar")
  - Direction (text-xs text-tertiary, "LTR" | "RTL")
  - Active toggle (Switch) — PUT /api/v1/admin/languages/:id { isActive }
  - Users using this language (text-sm text-tertiary, integer count)
Data source: GET /api/v1/admin/languages
Actions:
  - Toggle switch → PUT /api/v1/admin/languages/:id { isActive: boolean }
Empty state: n/a (10 languages always seeded)
Loading state: 10 skeleton rows

---

FIRST-TIME USER EXPERIENCE: All 10 seeded languages shown. English is active by default.

RESPONSIVE BEHAVIOR: Table is full-width. Direction column hidden on mobile.

---

--- PAGE: Admin Referrals
Route: /admin/referrals
File: apps/web/app/admin/referrals/page.tsx
Module: 1.6.1 — ReferralSystem
Sprint: Sprint 6
Layout: Admin Shell (DOC13 §5.2)
Auth: Requires admin
Stitch: admin_referrals/
---

PURPOSE: Monitor the referral program — total earnings, conversion rates, and individual referral records.

NAVIGATION:
  Breadcrumb: "Admin > Referrals"
  Back link: none
  Page tabs: none

---

SECTION: Stats Cards
Position: scrollable (p-6)
Component(s): StatsCard (4-column grid)
Content:
  - Card 1: "Total referrals" — N (Users icon)
  - Card 2: "Conversions" — N (CheckCircle icon, text-success)
  - Card 3: "Total credits issued" — "$X.XX" (DollarSign icon)
  - Card 4: "Conversion rate" — "X%" (TrendingUp icon)
Data source: GET /api/v1/admin/referrals (stats summary)
Actions: none
Empty state: All 0
Loading state: 4 skeleton stat cards

---

SECTION: Referrals DataTable
Position: scrollable (p-6 pt-0)
Component(s): DataTable
Content:
  Table columns:
  - Referrer (Avatar + name + email)
  - Referred user (Avatar + name + email)
  - Status badge: "Signed up" (info) | "Converted" (success)
  - Commission (text-sm, "$X.XX" or "—")
  - Date (text-sm text-tertiary)
Data source: GET /api/v1/admin/referrals?page=1&perPage=25
Actions: none
Empty state:
  - Icon: Users (48px, text-tertiary)
  - Title: "No referrals yet"
  - Description: "Referral activity will appear here once users share their links."
Loading state: 5 skeleton rows

---

FIRST-TIME USER EXPERIENCE: Empty state shown.

RESPONSIVE BEHAVIOR: Table scrolls horizontally on mobile.

---

--- PAGE: Admin Cron Jobs
Route: /admin/cronjobs
File: apps/web/app/admin/cronjobs/page.tsx
Module: 1.6.7 — BackgroundJobs
Sprint: Sprint 6
Layout: Admin Shell (DOC13 §5.2)
Auth: Requires admin
Stitch: admin_cron_jobs/
---

PURPOSE: Monitor background job execution — last run time, status, duration, and execution logs.

NAVIGATION:
  Breadcrumb: "Admin > Cron Jobs"
  Back link: none
  Page tabs: none

---

SECTION: Page Header
Position: sticky (h-14, px-6, border-b, bg-surface)
Component(s): none
Content:
  - Page title: "Cron Jobs" (text-xl font-bold)
  - Subheading: "Background job execution status" (text-sm text-secondary)
Data source: none
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Jobs List
Position: scrollable (p-6)
Component(s): Card (default), CronLogViewer, Badge
Content:
  Each job row (accordion-style, click to expand logs):
  - Job name (text-sm font-medium, e.g. "checkStaleSessions", "resetBuildCredits")
  - Schedule (text-xs font-mono text-tertiary, e.g. "Every 5 minutes", "1st of month at 00:00")
  - Last run (text-sm text-tertiary, relative: "3 minutes ago")
  - Last status badge: "Success" (success) | "Failed" (danger) | "Running" (info, pulsing) | "Never run" (default)
  - Last duration (text-sm text-tertiary, e.g. "1.2s")
  - Next run (text-sm text-tertiary, absolute: "in 2 minutes")
  - Expand button (ChevronDown icon) → shows CronLogViewer
  CronLogViewer (expanded):
  - Paginated log entries (most recent first):
    - Run date, Status badge, Duration, Log output (monospace, collapsible)
  All 12 jobs listed:
  1. checkStaleSessions — Every 5 minutes
  2. cleanWorkspaces — Every hour
  3. manageSubscriptions — Daily at 02:00
  4. processAccountDeletion — Daily at 05:00
  5. provisionSsl — Every 30 minutes
  6. pruneData — Daily at 03:00 (audit logs + cron logs); on demand for data exports (triggered when processDataExport job runs)
  7. purgeOldProjects — Daily at 05:00
  8. resetBuildCredits — 1st of month at 00:00
  9. processDataExport — On demand (triggered by POST /api/v1/profile/export-data)
  10. sendRenewalReminders — Daily at 09:00
  11. flushSentryReports — Every 5 minutes
  12. refreshInternalAiContent — 3x daily at 05:00, 12:00, 17:00
Data source: GET /api/v1/admin/cronjobs, GET /api/v1/admin/cronjobs/:name/logs
Actions:
  - Click job row → expands CronLogViewer
  - Pagination in log viewer
Empty state: "Never run" status for all jobs on fresh install
Loading state: 12 skeleton job rows

---

FIRST-TIME USER EXPERIENCE: All jobs show "Never run" status.

RESPONSIVE BEHAVIOR: Job rows are full-width. Log viewer scrolls horizontally for long output.


--- PAGE: Admin Landing Editor
Route: /admin/landing
File: apps/web/app/admin/landing/page.tsx
Module: 1.2.8 — AdminLandingEditor
Sprint: Sprint 2
Status: ✅ COMPLETE (Sprint 2)
Layout: Admin Shell (DOC13 §5.2)
Auth: Requires admin
Stitch: admin_landing_editor/ + admin_landing_editor_impersonation_active/ + admin_landing_editor_production_grade_builder/ + admin_builder_enhanced_add_section_modal/
---

PURPOSE: Allows admins to manage the public landing page content. Provides CRUD for LandingSection records (hero, features, pricing, testimonials, faq, cta, stats), their LandingContent (locale-specific text fields), and LandingItem records (repeatable items within a section, e.g. individual feature cards or FAQ entries). The + button in the left sidebar opens the Add Section Modal, allowing admins to add new section types to the landing page from a blueprint picker.

NAVIGATION:
  Breadcrumb: "Admin > Landing Page"
  Back link: none
  Page tabs: none

SECTION: Page Header
Position: top (p-6 pb-0)
Component(s): none
Content:
  - Page title: "Landing Page" (text-xl font-bold)
  - Subheading: "Manage your public landing page sections and content" (text-sm text-secondary)
  - "Preview landing page" button (variant=secondary, size=sm, ExternalLink icon) → opens / in new tab
Data source: none
Actions: none

SECTION: Sections List (Left Sidebar)
Position: left sidebar (w-72, col-span-3 equivalent, border-r)
Component(s): Input (search), Button (add), SectionListItem
Content:
  - Search input (placeholder="Search components...", search icon) — filters section list client-side
  - "Layout Sections" header + add_circle button (opens Add Section Modal)
  - Each section item (card style):
    - Icon (material-symbols-outlined) + section label
    - Active state: bg-white shadow-sm
    - Inactive state: bg-slate-50 hover:bg-white hover:shadow-sm
    - On hover: visibility toggle icon + drag_indicator icon
  Sections listed (in sortOrder): hero, features, pricing, testimonials, faq, cta, stats
  - AI Generator card (gradient violet, "Generate Copy" button — R&D badge, disabled)
Data source: GET /api/v1/admin/landing/sections
Actions:
  - Click section item → sets active section, loads editor
  - Visibility icon (on hover) → PUT /api/v1/admin/landing/sections/:id (isEnabled toggle)
  - add_circle button → opens Add Section Modal
Empty state: "No sections found. Run the database seeder to create default sections."
Loading state: 7 skeleton rows

SECTION: Add Section Modal
Component(s): Dialog (full-screen overlay, max-w-5xl), SectionBlueprintCard
Stitch: admin_builder_enhanced_add_section_modal/
Content:
  - Modal header: "Add Section" title + "Select a blueprint to begin" subheading + close button
  - AI flux bar (animated gradient, 2px height, below header)
  - Blueprint grid (4 columns, responsive): each card shows:
    - Icon (material-symbols-outlined, filled, 4:3 aspect ratio, violet-50 bg)
    - Category label (text-[10px] font-mono text-primary uppercase, e.g. "Modern Display")
    - Section name (text-lg font-bold, e.g. "Hero")
    - Description (text-xs text-on-surface-variant)
    - Variant count (text-[10px] font-mono, e.g. "4 Variants") + add_circle icon (appears on hover)
    - Hover: shadow-2xl, -translate-y-1.5, border-primary/20
    - Stagger animation (fadeInUp, 0.1s delay increments per card)
  Available blueprints: Hero, Features, Pricing, Testimonials, FAQ, Stats
  (Gallery and Contact shown in stitch but are Sprint 4+ section types — shown disabled with sprint badge in admin landing context)
  - Modal footer: AI suggestion label ("AI suggesting based on product niche") + Cancel + "Select Layout" buttons
Data source: none (static blueprint list from SECTION_CONFIG)
Actions:
  - Click blueprint card → selects it (highlighted state)
  - "Select Layout" → POST /api/v1/admin/landing/sections (body: { type: selectedType, sortOrder: sections.length }) → closes modal, sets new section as active, refreshes list
  - "Cancel" / close button → closes modal without action
Empty state: n/a
Loading state: n/a (static list)

SECTION: Editor Header
Position: top of col-span-9 main area
Component(s): none
Content:
  - "EDITOR MODE" label (font-mono text-[11px] uppercase tracking-[0.2em] text-violet-600)
  - Section name as h1 (text-3xl font-black, e.g. "Hero Section")
  - Right: "Discard Changes" button (shown when dirty) + "Save Section" button (variant=primary)
Data source: active section state
Actions:
  - "Discard Changes" → resets content fields to last saved state
  - "Save Section" → PUT /api/v1/admin/landing/sections/:id/content (all fields, locale=en)

SECTION: Marketing Content Card (col-span-8)
Position: grid col-span-8 within col-span-9 main area
Component(s): Card (white, rounded-2xl), StitchInput, StitchTextarea, FeaturesListEditor
Content:
  - "MARKETING CONTENT" heading (font-mono uppercase tracking-widest)
  - Dynamic fields from SECTION_CONFIG[activeType].contentFields:
    - hero: Hero Headline (large input), Sub-headline Description (textarea), Primary CTA Label (input), CTA Link Destination (input)
    - features: Section Headline (large input), Section Subheadline (textarea)
    - pricing: Section Headline (large input), Section Subheadline (textarea)
    - testimonials: Section Headline (large input)
    - faq: Headline (large input)
    - cta: Headline (large input), Subheadline (textarea), CTA Button Text (input), CTA Link (input)
    - stats: Headline (large input)
Data source: section.contents (locale=en)
Actions: field changes set dirty=true

SECTION: Right Sidebar Panels (col-span-4) — Sprint 5
Position: grid col-span-4 within col-span-9 main area
Component(s): CollapsiblePanel (each panel has expand_more toggle)
Content:
  All panels disabled (opacity-60, pointer-events-none) with SprintBadge "Sprint 5":
  - Media Assets (default open): image upload area, file name row, image alignment buttons
  - Typography (default collapsed): Font Size, Line Height, Letter Spacing, Font Weight, Text Align
  - Background Settings (default collapsed): Overlay Opacity slider, Theme Color swatches, Extended Colors, Spacing grid, Borders & Effects
  - Button Settings (default collapsed): Button bg/text color pickers, Border Radius, Padding H/V
  - Animation Effects (default collapsed): Text Animation, Image Animation, Section Animation (all selects)
Data source: none (static disabled UI)
Actions: collapse/expand toggle per panel (pointer-events-auto on toggle button only)

SECTION: Items Management (below grid, full width)
Position: scrollable (below col-span-12 grid)
Component(s): Card (white, rounded-2xl), ItemEditor, FeaturesListEditor
Content:
  - "[ItemLabel]s (count)" heading + "Add [ItemLabel]" button
  - Add item inline form (shown when showAddItem=true): dashed violet border, fields from SECTION_CONFIG[activeType].itemFields
  - Existing items: each in ItemEditor card with per-item Save button (shown when dirty)
  - Empty state: dashed border "Add [ItemLabel]" button
  Shown only for sections with hasItems=true: features, pricing, testimonials, faq, stats
Data source: section.items
Actions:
  - "Add [ItemLabel]" → POST /api/v1/admin/landing/sections/:id/items
  - Per-item Save → PUT /api/v1/admin/landing/sections/:id/items/:itemKey
  - Per-item Delete → DELETE /api/v1/admin/landing/sections/:id/items/:itemKey


--- PAGE: Admin Settings
Route: /admin/settings
File: apps/web/app/admin/settings/page.tsx
Module: 1.2.6 — SystemSettings
Sprint: Sprint 2
Layout: Settings Page Pattern (DOC13 §5.3) within Admin Shell
Auth: Requires admin
Stitch: admin_settings/ (base layout) + admin_settings_ai_tab/ + admin_settings_auth_tab/ + admin_settings_billing_tab/ + admin_settings_domains_tab/ + admin_settings_email_tab/ + admin_settings_gdpr_tab/ + admin_settings_integrations_tab/ + admin_settings_referral_tab/ + admin_settings_clear_cache_modal/ + admin_settings_backup_database_popup/ + admin_settings_maintenance_mode_modal/
Status: ✅ COMPLETE (Sprint 2)
---

PURPOSE: Configure all system-wide settings across 9 categories: General, Email, AI, Billing, Auth, Domains, GDPR, Referral, and Integrations.

NAVIGATION:
  Breadcrumb: "Admin > Settings"
  Back link: none
  Page tabs: General | Email | AI | Billing | Auth | Domains | GDPR | Referral | Integrations (pill-style horizontal tab bar — NOT left nav)

LAYOUT:
  - Pill tab bar (horizontal scroll, active = bg-violet-600 text-white rounded-full)
  - grid-cols-12: col-span-8 tab content + col-span-4 sidebar
  - Floating save bar (fixed bottom glass-panel, appears when any tab has unsaved changes)

SIDEBAR (col-span-4):
  - System Health card (static placeholder — R&D)
  - Quick Actions: Clear Cache (R&D badge), Backup Database (R&D badge), Maintenance Mode (wired)
  - API Load Distribution (static placeholder — R&D)

MODALS:
  - Clear Cache: UI only, CTA disabled with R&D badge
  - Backup Database: UI only, CTA disabled with R&D badge
  - Maintenance Mode: fully wired to PUT /api/v1/admin/settings/general { maintenance_mode: "true" }

SPRINT 2 KEYS (functional):
  general: app_name, app_url, support_email, app_description, timezone, maintenance_mode, maintenance_message
  email: from_name, from_email, smtp_host, smtp_port, smtp_user, smtp_pass, resend_api_key
  ai: default_ai_provider, max_iterations, enable_user_ai_keys
  billing: currency, tax_rate, invoice_prefix, bank_details
  auth: registration_enabled, email_verification_required, google_oauth_enabled
  domains: primary_domain, enable_subdomains, enable_custom_domains
  gdpr: cookie_consent_enabled, data_retention_days, deletion_grace_days
  referral: referral_enabled, signup_bonus_amount, commission_rate
  integrations: recaptcha_site_key, recaptcha_secret_key, ga_measurement_id

FUTURE SPRINT FIELDS (disabled with badge — see SettingsTabs.tsx for full list):
  Sprint 3–6 and R&D fields are shown in the UI but disabled with sprint badge labels.

---

---

SECTION: Settings Left Nav
Position: sticky (top-8, w-48)
Component(s): SettingsTabs
Content:
  - "General" (active by default)
  - "Email"
  - "AI"
  - "Billing"
  - "Auth"
  - "Domains"
  - "GDPR"
  - "Referral"
  - "Integrations"
Data source: none
Actions: Click nav item → scrolls to or shows that settings group
Empty state: n/a
Loading state: n/a

---

SECTION: General Tab
Position: scrollable (settings content)
Component(s): Input, Textarea, Switch, Button
Content:
  Section heading: "General settings" + border-t
  Two-column form rows:
  - "App name" / Input type=text, placeholder="WebSwiftAI"
    - Helper: "Displayed in the browser tab, emails, and throughout the UI"
  - "App URL" / Input type=url, placeholder="https://app.yourdomain.com"
    - Helper: "The primary URL of your application"
  - "Support email" / Input type=email, placeholder="support@yourdomain.com"
    - Helper: "Users will see this address in system emails"
  - "App logo URL" / Input type=url, placeholder="https://..."
    - Helper: "URL to your logo image (SVG or PNG, min 200×200px)"
  - "Maintenance mode" / Switch
    - Helper: "When enabled, all users see a maintenance page. Admins can still log in."
  - "Registration enabled" / Switch
    - Helper: "Disable to prevent new user registrations"
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/admin/settings (group: general), PUT /api/v1/admin/settings/general
Actions: "Save changes" → PUT /api/v1/admin/settings/general
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: Email Tab
Position: scrollable (settings content)
Component(s): Select, Input, Switch, Button
Content:
  Section heading: "Email settings" + border-t
  Two-column form rows:
  - "Email provider" / Select: "Resend" | "SMTP"
    - Helper: "Resend is recommended for reliability and deliverability"
  - "From name" / Input type=text, placeholder="WebSwiftAI"
    - Helper: "The sender name shown in email clients"
  - "From email" / Input type=email, placeholder="noreply@yourdomain.com"
    - Helper: "Must be a verified sender address in your email provider"
  Resend fields (shown when provider=Resend):
  - "Resend API key" / Input type=password, placeholder="re_..."
    - Helper: "Your Resend API key from resend.com/api-keys"
  SMTP fields (shown when provider=SMTP):
  - "SMTP host" / Input type=text, placeholder="smtp.yourdomain.com"
  - "SMTP port" / Input type=number, placeholder="587"
  - "SMTP username" / Input type=text
  - "SMTP password" / Input type=password
  - "SMTP encryption" / Select: "TLS" | "SSL" | "None"
  - "Test email" button (variant=secondary, size=sm) → sends test email to admin address
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/admin/settings (group: email), PUT /api/v1/admin/settings/email
Actions: "Save changes", "Test email"
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: AI Tab
Position: scrollable (settings content)
Component(s): Select, Input, Switch, Button
Content:
  Section heading: "AI settings" + border-t
  Two-column form rows:
  - "Default AI provider" / Select: [list of active AI providers from DB]
    - Helper: "Used for builds when no user-specific provider is configured"
  - "Default AI model" / Input type=text, placeholder="claude-3-5-sonnet-20241022"
    - Helper: "The model name to use with the default provider"
  - "Max build iterations" / Input type=number, placeholder="30"
    - Helper: "Maximum number of AI iterations per build (1–100)"
  - "Allow users to use own API keys" / Switch
    - Helper: "When enabled, users on eligible plans can supply their own AI API keys"
  - "Repeated prompt detection" / Switch
    - Helper: "Detects when users send very similar prompts and adds a warning to the AI"
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/admin/settings (group: ai), PUT /api/v1/admin/settings/ai
Actions: "Save changes"
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: Billing Tab
Position: scrollable (settings content)
Component(s): Select, Input, Switch, Button
Content:
  Section heading: "Billing settings" + border-t
  Two-column form rows:
  - "Currency" / Select: "USD ($)" | "EUR (€)" | "GBP (£)" | "CAD ($)" | "AUD ($)"
    - Helper: "Currency used for all plan prices and invoices"
  - "Tax rate (%)" / Input type=number, placeholder="0", step="0.01"
    - Helper: "Applied to all transactions. Set to 0 to disable tax."
  - "Invoice prefix" / Input type=text, placeholder="INV-"
    - Helper: "Prefix for invoice numbers (e.g. INV-0001)"
  - "Free trial days" / Input type=number, placeholder="0"
    - Helper: "Number of free trial days for new users. Set to 0 to disable."
  - "Enable yearly billing" / Switch
    - Helper: "Show yearly billing option on the pricing page"
  - "Yearly discount (%)" / Input type=number, placeholder="20" (shown when yearly billing enabled)
    - Helper: "Discount applied to yearly plans vs monthly"
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/admin/settings (group: billing), PUT /api/v1/admin/settings/billing
Actions: "Save changes"
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: Auth Tab
Position: scrollable (settings content)
Component(s): Switch, Input, Button
Content:
  Section heading: "Authentication settings" + border-t
  Two-column form rows:
  - "Google OAuth enabled" / Switch
    - Helper: "Allow users to sign in with their Google account"
  - "Google Client ID" / Input type=text, placeholder="XXXXXXXX.apps.googleusercontent.com" (shown when Google enabled)
  - "Google Client Secret" / Input type=password (shown when Google enabled)
  - "Email verification required" / Switch
    - Helper: "Require users to verify their email before accessing the dashboard"
  - "Session duration (hours)" / Input type=number, placeholder="720"
    - Helper: "How long a user session remains valid (default: 720 hours = 30 days)"
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/admin/settings (group: auth), PUT /api/v1/admin/settings/auth
Actions: "Save changes"
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: Domains Tab
Position: scrollable (settings content)
Component(s): Input, Switch, Button
Content:
  Section heading: "Domain settings" + border-t
  Two-column form rows:
  - "Primary domain" / Input type=text, placeholder="yourdomain.com"
    - Helper: "The root domain for user subdomains (e.g. user.yourdomain.com)"
  - "Server IP address" / Input type=text, placeholder="1.2.3.4"
    - Helper: "Shown to users as the A record target for custom domains"
  - "Enable subdomains" / Switch
    - Helper: "Allow users on eligible plans to publish to a subdomain"
  - "Enable custom domains" / Switch
    - Helper: "Allow users on eligible plans to connect their own domain"
  - "SSL auto-provisioning" / Switch
    - Helper: "Automatically provision Let's Encrypt SSL certificates for verified custom domains"
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/admin/settings (group: domains), PUT /api/v1/admin/settings/domains
Actions: "Save changes"
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: GDPR Tab
Position: scrollable (settings content)
Component(s): Switch, Textarea, Button
Content:
  Section heading: "GDPR & privacy settings" + border-t
  Two-column form rows:
  - "Cookie consent banner" / Switch
    - Helper: "Show a cookie consent banner to new visitors"
  - "Cookie banner text" / Textarea, placeholder="We use cookies to improve your experience..."
    - Helper: "Text shown in the cookie consent banner"
  - "Privacy policy URL" / Input type=url, placeholder="https://yourdomain.com/privacy"
    - Helper: "Linked from the cookie banner and registration form"
  - "Data retention (days)" / Input type=number, placeholder="365"
    - Helper: "How long to retain audit logs and cron logs before pruning"
  - "Account deletion grace period (days)" / Input type=number, placeholder="7"
    - Helper: "Days between deletion request and permanent deletion"
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/admin/settings (group: gdpr), PUT /api/v1/admin/settings/gdpr
Actions: "Save changes"
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: Referral Tab
Position: scrollable (settings content)
Component(s): Switch, Input, Select, Button
Content:
  Section heading: "Referral program settings" + border-t
  Two-column form rows:
  - "Enable referral program" / Switch
    - Helper: "Allow users to generate referral links and earn credits"
  - "Commission type" / Select: "Percentage" | "Fixed amount" (shown when enabled)
    - Helper: "How referral commissions are calculated"
  - "Commission value" / Input type=number, placeholder="20" (shown when enabled)
    - Helper: "Percentage (e.g. 20 = 20%) or fixed amount in your currency"
  - "Minimum payout" / Input type=number, placeholder="10" (shown when enabled)
    - Helper: "Minimum credit balance required before credits can be used for payment"
  - "Cookie duration (days)" / Input type=number, placeholder="30" (shown when enabled)
    - Helper: "How long the referral cookie persists in the visitor's browser"
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/admin/settings (group: referral), PUT /api/v1/admin/settings/referral
Actions: "Save changes"
Empty state: n/a
Loading state: Skeleton form fields

---

SECTION: Integrations Tab
Position: scrollable (settings content)
Component(s): Input, Switch, Button
Content:
  Section heading: "Third-party integrations" + border-t
  Two-column form rows:
  - "Sentry DSN" / Input type=text, placeholder="https://...@sentry.io/..."
    - Helper: "Error tracking via Sentry. Leave blank to disable."
  - "Google Analytics ID" / Input type=text, placeholder="G-XXXXXXXXXX"
    - Helper: "Google Analytics 4 measurement ID. Leave blank to disable."
  - "Crisp website ID" / Input type=text, placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
    - Helper: "Crisp live chat widget ID. Leave blank to disable."
  - Save button (right-aligned, appears when dirty)
Data source: GET /api/v1/admin/settings (group: integrations), PUT /api/v1/admin/settings/integrations
Actions: "Save changes"
Empty state: n/a
Loading state: Skeleton form fields

---

FIRST-TIME USER EXPERIENCE:
All settings are pre-populated with defaults from the installer wizard (app name, app URL, admin email). Admin should configure email settings and at least one payment gateway before going live.

RESPONSIVE BEHAVIOR:
Settings left nav becomes a Select dropdown at top of page on mobile. Two-column form rows stack to single column on mobile.

---

# GROUP 4 — MARKETING (PUBLIC)

---

--- PAGE: Landing Page
Route: /
File: apps/web/app/(marketing)/page.tsx
Module: 1.6.6 — LandingPage
Sprint: Sprint 6
Layout: Marketing Layout (public nav + footer — DOC13 §5)
Auth: Public
Stitch: landing_page/
---

PURPOSE: Convert visitors into registered users by showcasing the product's value proposition, features, social proof, and pricing.

SEO: generateMetadata()
SEO METADATA:
  title: "WebSwiftAI — Next-Gen No-Code Platform"
  description: "Build stunning websites without writing a single line of code. AI handles everything — design, layout, and logic. Just describe, click, launch."
  og:image: /og-image.png
  twitter:card: summary_large_image

NAVIGATION:
  Breadcrumb: none
  Back link: none
  Page tabs: none

---

SECTION: Marketing Navbar
Position: sticky (top-0, h-16, bg-surface/80 backdrop-blur, border-b, z-50)
Component(s): Navbar
Content:
  - Logo (left): App logo SVG + app name (text-base font-semibold)
  - Nav links (center, hidden on mobile): "Features" | "Pricing" | "Privacy"
  - Auth buttons (right):
    - "Sign in" (variant=ghost, size=sm) → /login
    - "Get started free" (variant=primary, size=sm) → /register
  - Mobile: hamburger menu (Menu icon) → slide-down nav with all links + auth buttons
Data source: none (static)
Actions: Nav links scroll to sections or route to pages
Empty state: n/a
Loading state: n/a

---

SECTION: Hero Section
Position: scrollable (py-24 desktop, py-16 mobile, text-center, max-w-4xl mx-auto)
Component(s): HeroSection, Button
Content:
  - Eyebrow badge: "Next-Gen No-Code Platform" (Badge, info variant, rounded-full)
  - Headline (hero-headline, DOC13 §2.5):
    "The Next-Gen No-Code Platform"
    (gradient-text applied to "No-Code")
  - Subheadline (hero-subheadline):
    "Build stunning websites without writing a single line of code. AI handles everything — design, layout, and logic. Just describe, click, launch."
  - CTA buttons:
    - Primary: "Start building for free" (variant=primary, size=lg) → /register
    - Secondary: "See how it works" (variant=secondary, size=lg) → scrolls to demo section
  - Social proof: "Join 10,000+ builders already using WebSwiftAI" (text-sm text-tertiary, centered)
  - Hero image/video: Product screenshot or animated demo (rounded-2xl shadow-lg, mt-12, max-w-5xl mx-auto)
Data source: GET /api/v1/landing (section type: hero)
Actions:
  - "Start building for free" → /register
  - "See how it works" → smooth scroll to demo section
Empty state: n/a
Loading state: n/a

---

SECTION: Stats Section
Position: scrollable (py-12, bg-surface-raised, border-y)
Component(s): StatsSection
Content:
  4-column stats grid:
  - "10,000+" / "Websites built" (text-3xl font-bold / text-sm text-secondary)
  - "50+" / "AI models supported" (text-3xl font-bold / text-sm text-secondary)
  - "99.9%" / "Uptime guarantee" (text-3xl font-bold / text-sm text-secondary)
  - "< 2 min" / "Average build time" (text-3xl font-bold / text-sm text-secondary)
Data source: GET /api/v1/landing (section type: stats)
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Features Section
Position: scrollable (py-20, max-w-6xl mx-auto)
Component(s): FeaturesSection
Content:
  - Section headline: "Everything you need to build the web" (section-headline, DOC13 §2.5, centered)
  - Section subheadline: "From idea to live website in minutes — no technical skills required" (text-xl text-secondary, centered)
  6-feature grid (3 columns desktop, 2 tablet, 1 mobile):
  Feature 1:
  - Icon: Zap (32px, text-brand, bg-info rounded-xl p-2)
  - Title: "AI-powered building"
  - Description: "Describe what you want in plain English. Our AI writes the code, designs the layout, and builds your website automatically."
  Feature 2:
  - Icon: Eye (32px, text-brand)
  - Title: "Live preview"
  - Description: "See your website update in real time as the AI builds it. Switch between desktop, tablet, and mobile views instantly."
  Feature 3:
  - Icon: Globe (32px, text-brand)
  - Title: "One-click publishing"
  - Description: "Publish your website to a free subdomain with one click. Connect your own domain when you're ready."
  Feature 4:
  - Icon: Palette (32px, text-brand)
  - Title: "Beautiful templates"
  - Description: "Start from a professionally designed template or build from scratch. Every template is fully customizable."
  Feature 5:
  - Icon: Shield (32px, text-brand)
  - Title: "Your own AI keys"
  - Description: "Use your own OpenAI or Anthropic API key for unlimited builds. Your keys, your control."
  Feature 6:
  - Icon: BarChart (32px, text-brand)
  - Title: "Built-in analytics"
  - Description: "Track visitors, page views, and engagement for every website you publish — no third-party tools needed."
Data source: GET /api/v1/landing (section type: features)
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Pricing Section
Position: scrollable (py-20, bg-surface-raised)
Component(s): PricingSection, PlanCard
Content:
  - Section headline: "Simple, transparent pricing" (section-headline, centered)
  - Section subheadline: "Start free. Upgrade when you're ready." (text-xl text-secondary, centered)
  - Billing period toggle: "Monthly" | "Yearly (save 20%)"
  - Plan cards grid (same as /pricing page — see that page for full detail)
  - "View all features" link → /pricing
Data source: GET /api/v1/billing/plans (public)
Actions:
  - Plan CTA buttons → /register (for unauthenticated users)
  - "View all features" → /pricing
Empty state: n/a
Loading state: 3 skeleton plan cards

---

SECTION: Testimonials Section
Position: scrollable (py-20, max-w-6xl mx-auto)
Component(s): TestimonialsSection
Content:
  - Section headline: "Loved by builders worldwide" (section-headline, centered)
  3-column testimonial grid:
  Testimonial 1:
  - Stars: ★★★★★
  - Quote: "I built my entire portfolio website in under 10 minutes. The AI understood exactly what I wanted and the result was stunning."
  - Author: "Sarah M." / "Freelance Designer"
  - Avatar: initials "SM" (bg-violet-100 text-violet-700)
  Testimonial 2:
  - Stars: ★★★★★
  - Quote: "We replaced our $5,000/month web agency with WebSwiftAI. Our landing pages now go live in hours, not weeks."
  - Author: "James K." / "Marketing Director"
  - Avatar: initials "JK"
  Testimonial 3:
  - Stars: ★★★★★
  - Quote: "As a non-technical founder, this is a game changer. I can iterate on my startup's website as fast as my ideas change."
  - Author: "Priya R." / "Startup Founder"
  - Avatar: initials "PR"
Data source: GET /api/v1/landing (section type: testimonials)
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: FAQ Section
Position: scrollable (py-20, max-w-3xl mx-auto)
Component(s): FaqSection
Content:
  - Section headline: "Frequently asked questions" (section-headline, centered)
  Accordion items:
  Q1: "Do I need to know how to code?"
  A1: "No. WebSwiftAI handles all the code. You describe what you want in plain English and the AI builds it for you."
  Q2: "What AI models does WebSwiftAI use?"
  A2: "We support OpenAI (GPT-4o, o1), Anthropic (Claude 3.5 Sonnet), DeepSeek, Grok, and ZhipuAI. You can use our platform credits or bring your own API key."
  Q3: "Can I use my own domain?"
  A3: "Yes. Pro and higher plans include custom domain support. Point your domain's A record to our server and we handle SSL automatically."
  Q4: "What happens if I run out of build credits?"
  A4: "You can upgrade your plan, wait for your monthly reset, or use your own AI API key for unlimited builds."
  Q5: "Can I export my website code?"
  A5: "Yes. Your built website is a standard React/Vite project. You can download the source code at any time."
  Q6: "Is there a free plan?"
  A6: "Yes. The free plan includes a limited number of build credits per month and subdomain hosting. No credit card required."
Data source: GET /api/v1/landing (section type: faq)
Actions: Click accordion item → expands/collapses answer
Empty state: n/a
Loading state: n/a

---

SECTION: CTA Section
Position: scrollable (py-20, bg-gradient-brand, text-white, text-center)
Component(s): CtaSection, Button
Content:
  - Headline: "Ready to build your website?" (text-4xl font-bold text-white)
  - Subheadline: "Join thousands of builders who ship faster with AI." (text-xl text-white/80)
  - Button: "Get started for free" (variant=secondary, size=lg, bg-white text-brand) → /register
  - Subtext: "No credit card required. Free plan available." (text-sm text-white/60)
Data source: GET /api/v1/landing (section type: cta)
Actions: "Get started for free" → /register
Empty state: n/a
Loading state: n/a

---

SECTION: Marketing Footer
Position: bottom (py-12, bg-surface, border-t)
Component(s): Footer
Content:
  - Logo + tagline: "WebSwiftAI — Next-Gen No-Code Platform"
  - Links column 1 "Product": Features | Pricing | Templates
  - Links column 2 "Company": Privacy | Terms | Contact
  - Links column 3 "Legal": Privacy Policy | Terms of Service
  - Social links: Twitter/X | GitHub (icon buttons)
  - Copyright: "© 2026 WebSwiftAI. All rights reserved."
Data source: none (static)
Actions: All links route to respective pages
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE: No difference — this is a public page.

RESPONSIVE BEHAVIOR:
Hero: headline scales from text-5xl to text-3xl on mobile. CTA buttons stack vertically on mobile. Features grid: 1 column on mobile. Testimonials: 1 column on mobile. Footer: single column on mobile.

---

--- PAGE: Pricing
Route: /pricing
File: apps/web/app/(marketing)/pricing/page.tsx
Module: 1.6.6 — LandingPage
Sprint: Sprint 6
Layout: Marketing Layout (public nav + footer)
Auth: Public
Stitch: pricing_page/
---

PURPOSE: Show all available plans with full feature comparison so visitors can choose the right plan before registering.

SEO: generateMetadata()

NAVIGATION:
  Breadcrumb: none
  Back link: none
  Page tabs: none

---

SECTION: Marketing Navbar
Position: sticky
Component(s): Navbar
Content: Same as landing page navbar
Data source: none
Actions: Same as landing page
Empty state: n/a
Loading state: n/a

---

SECTION: Pricing Header
Position: scrollable (py-16, text-center, max-w-3xl mx-auto)
Component(s): none
Content:
  - Headline: "Pricing that scales with you" (text-4xl font-bold, centered)
  - Subheadline: "Start free. No credit card required. Upgrade when you need more." (text-xl text-secondary, centered)
  - Billing period toggle: "Monthly" | "Yearly (save 20%)"
Data source: none
Actions: Toggle switches plan prices
Empty state: n/a
Loading state: n/a

---

SECTION: Plan Cards
Position: scrollable (py-8, max-w-6xl mx-auto)
Component(s): PlanCard
Content:
  Each PlanCard (same structure as /dashboard/billing/plans):
  - Plan name, price, description
  - Features list (full list, not truncated)
  - All limits (credits, projects, subdomains, custom domains, Firebase, storage, own API key)
  - CTA: "Get started free" (free plan) | "Start [Plan Name]" (paid plans) → /register
  - "Most popular" badge on isPopular plan
Data source: GET /api/v1/billing/plans (public)
Actions: CTA buttons → /register (unauthenticated) or /dashboard/billing/plans (authenticated)
Empty state: n/a
Loading state: 3 skeleton plan cards

---

SECTION: Feature Comparison Table
Position: scrollable (py-12, max-w-5xl mx-auto)
Component(s): none (custom table)
Content:
  - Section heading: "Compare all features" (text-2xl font-bold, centered)
  Full comparison table with rows:
  - Build credits/month
  - Max projects
  - Subdomain hosting
  - Custom domains
  - Firebase integration
  - File storage
  - Use own AI API key
  - Priority support
  - Template access
  Each cell: value or CheckCircle (success) / X (danger)
Data source: GET /api/v1/billing/plans
Actions: none
Empty state: n/a
Loading state: Skeleton table

---

SECTION: FAQ (Billing-focused)
Position: scrollable (py-12, max-w-3xl mx-auto)
Component(s): FaqSection
Content:
  Q1: "Can I change plans at any time?"
  A1: "Yes. Upgrade or downgrade at any time. Upgrades take effect immediately. Downgrades take effect at the end of your billing period."
  Q2: "What payment methods do you accept?"
  A2: "We accept credit/debit cards via Stripe, PayPal, and bank transfers. You can also pay with referral credits."
  Q3: "Do you offer refunds?"
  A3: "We offer a 7-day money-back guarantee on all paid plans. Contact support within 7 days of your first payment."
Data source: none (static)
Actions: Accordion expand/collapse
Empty state: n/a
Loading state: n/a

---

SECTION: Marketing Footer
Position: bottom
Component(s): Footer
Content: Same as landing page footer
Data source: none
Actions: Same as landing page
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR:
Plan cards: 1 column on mobile. Feature comparison table scrolls horizontally on mobile.

---

--- PAGE: Privacy Policy
Route: /privacy
File: apps/web/app/(marketing)/privacy/page.tsx
Module: 1.6.6 — LandingPage
Sprint: Sprint 6
Layout: Marketing Layout (public nav + footer)
Auth: Public
Stitch: privacy_policy/
---

PURPOSE: Display the platform's privacy policy for legal compliance and user transparency.

SEO: generateMetadata()

NAVIGATION:
  Breadcrumb: none
  Back link: none
  Page tabs: none

---

SECTION: Marketing Navbar
Position: sticky
Component(s): Navbar
Content: Same as landing page
Data source: none
Actions: Same as landing page
Empty state: n/a
Loading state: n/a

---

SECTION: Privacy Policy Content
Position: scrollable (py-16, max-w-3xl mx-auto px-6)
Component(s): none (static content)
Content:
  - Page title: "Privacy Policy" (text-4xl font-bold)
  - Last updated: "Last updated: January 1, 2026" (text-sm text-tertiary)
  - Sections (h2 headings, body text):
    1. "Information We Collect" — account data, usage data, cookies
    2. "How We Use Your Information" — service delivery, communications, analytics
    3. "Data Sharing" — no sale of data, third-party processors (Stripe, Resend, Sentry)
    4. "Data Retention" — account data retained while active, deleted on request
    5. "Your Rights" — access, correction, deletion, export (GDPR)
    6. "Cookies" — essential cookies, analytics cookies, consent management
    7. "Security" — encryption at rest and in transit, access controls
    8. "Contact Us" — support@yourdomain.com
Data source: none (static)
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Marketing Footer
Position: bottom
Component(s): Footer
Content: Same as landing page
Data source: none
Actions: Same as landing page
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR: Content is single-column, full-width on mobile with standard padding.

---

--- PAGE: Terms of Service
Route: /terms
File: apps/web/app/(marketing)/terms/page.tsx
Module: 1.6.6 — LandingPage
Sprint: Sprint 6
Layout: Marketing Layout (public nav + footer)
Auth: Public
Stitch: terms_of_service/
---

PURPOSE: Display the platform's terms of service for legal compliance.

NAVIGATION:
  Breadcrumb: none
  Back link: none
  Page tabs: none

---

SECTION: Marketing Navbar
Position: sticky
Component(s): Navbar
Content: Same as landing page
Data source: none
Actions: Same as landing page
Empty state: n/a
Loading state: n/a

---

SECTION: Terms of Service Content
Position: scrollable (py-16, max-w-3xl mx-auto px-6)
Component(s): none (static content)
Content:
  - Page title: "Terms of Service" (text-4xl font-bold)
  - Last updated: "Last updated: January 1, 2026" (text-sm text-tertiary)
  - Sections (h2 headings, body text):
    1. "Acceptance of Terms" — by using the service you agree to these terms
    2. "Use of Service" — permitted uses, prohibited activities
    3. "Account Responsibilities" — account security, accurate information
    4. "Intellectual Property" — platform IP, user-generated content ownership
    5. "Payment Terms" — subscription billing, refund policy (7-day guarantee)
    6. "Termination" — account suspension, deletion, effect of termination
    7. "Disclaimers" — service provided as-is, no warranty
    8. "Limitation of Liability" — liability cap, exclusions
    9. "Governing Law" — jurisdiction and dispute resolution
    10. "Contact Us" — support@yourdomain.com
Data source: none (static)
Actions: none
Empty state: n/a
Loading state: n/a

---

SECTION: Marketing Footer
Position: bottom
Component(s): Footer
Content: Same as landing page
Data source: none
Actions: Same as landing page
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR: Content is single-column, full-width on mobile with standard padding.


# GROUP 5 — SYSTEM PAGES

---

--- PAGE: Maintenance
Route: /maintenance
File: apps/web/app/maintenance/page.tsx
Module: 1.6.8 — ProductionHardening
Sprint: Sprint 6
Layout: None (standalone page, no sidebar, no nav)
Auth: Public
Stitch: maintenance_mode/ + system_maintenance/ (variant)
---

PURPOSE: Inform users that the platform is temporarily unavailable for maintenance. Shown to all non-admin users when maintenance mode is enabled in admin settings.

NAVIGATION:
  Breadcrumb: none
  Back link: none
  Page tabs: none

---

SECTION: Maintenance Content
Position: centered (full viewport, flex items-center justify-center, bg-canvas)
Component(s): none
Content:
  - App logo (32px, centered above content)
  - Icon: Wrench (64px, text-brand, centered)
  - Heading: "We'll be back soon" (text-3xl font-bold, centered)
  - Body: "We're performing scheduled maintenance. Please check back in a few minutes." (text-sm text-secondary, centered, max-w-sm)
  - Custom message (conditional, shown if admin has set a maintenance message in settings):
    - Italic text (text-sm text-secondary, centered, max-w-sm)
  - Button: "Try again" (variant=secondary, size=md) — reloads the page (window.location.reload())
Data source: GET /api/v1/system/status (maintenance message)
Actions:
  - "Try again" button — calls window.location.reload()
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE: No difference.

RESPONSIVE BEHAVIOR: Full-width on all screen sizes. Content centered vertically and horizontally.

---

--- PAGE: Installer Wizard
Route: /install
File: apps/web/app/install/page.tsx
Module: 1.2.7 — InstallerWizard
Sprint: Sprint 2
Layout: Auth Card (centered, no sidebar, no nav)
Auth: Public (only accessible when INSTALLER_ENABLED=true; returns 403 after installation)
Stitch: installer_welcome_step_1/ + installer_database_step_2/ + installer_admin_step_3/ + installer_complete_step_4/
---

PURPOSE: Guide the administrator through the first-run setup: database connection, admin account creation, and installation completion.

NAVIGATION:
  Breadcrumb: none
  Back link: none
  Page tabs: none (wizard steps replace tabs)

---

SECTION: Wizard Container
Position: centered (full viewport, flex items-center justify-center, bg-canvas)
Component(s): Card (flat elevation, max-w-[480px])
Content:
  - App logo (32px, centered above card)
  - Card heading: "WebSwiftAI Setup" (text-2xl font-bold, centered)
  - Step indicator: "Step X of 4" (text-sm text-tertiary, centered)
  - Progress bar (full-width, brand color, shows step progress)
Data source: GET /api/v1/install/status
Actions: none (container)
Empty state: n/a
Loading state: n/a

---

SECTION: Step 1 — Welcome
Position: inside card (p-6)
Component(s): none
Content:
  - Icon: Rocket (48px, text-brand, centered)
  - Heading: "Welcome to WebSwiftAI" (text-xl font-bold, centered)
  - Body: "This wizard will guide you through the initial setup. You'll need your database credentials and an email address for the admin account." (text-sm text-secondary, centered)
  - Requirements checklist:
    - CheckCircle (text-success) "PostgreSQL database"
    - CheckCircle (text-success) "Redis instance"
    - CheckCircle (text-success) "R2/S3 storage bucket"
  - Button: "Begin setup" (variant=primary, size=lg, full-width)
Data source: none
Actions: "Begin setup" → advances to Step 2
Empty state: n/a
Loading state: n/a

---

SECTION: Step 2 — Database Connection
Position: inside card (p-6)
Component(s): Input, Button
Content:
  - Heading: "Database connection" (text-xl font-bold)
  - Description: "Enter your PostgreSQL connection string. The installer will test the connection and run migrations." (text-sm text-secondary)
  - Label: "Database URL" * / Input type=text, placeholder="postgresql://user:password@host:5432/dbname"
    - Helper text: "PostgreSQL connection string"
  - Test result (shown after test):
    - Success: CheckCircle (text-success) + "Connection successful. Running migrations..."
    - Failure: XCircle (text-danger) + error message (e.g. "Connection refused: check host and port")
  - Button: "Test & continue" (variant=primary, size=lg, full-width)
Data source: POST /api/v1/install/database { databaseUrl }
Actions: "Test & continue" → tests connection, runs migrations, advances to Step 3
Empty state: n/a
Loading state: Button spinner + "Testing connection..."

---

SECTION: Step 3 — Admin Account
Position: inside card (p-6)
Component(s): Input, Button
Content:
  - Heading: "Create admin account" (text-xl font-bold)
  - Description: "This will be the primary administrator account for your WebSwiftAI installation." (text-sm text-secondary)
  - Label: "App name" * / Input type=text, placeholder="WebSwiftAI"
  - Label: "App URL" * / Input type=url, placeholder="https://app.yourdomain.com"
  - Label: "Admin name" * / Input type=text, placeholder="Admin"
  - Label: "Admin email" * / Input type=email, placeholder="admin@yourdomain.com"
  - Label: "Admin password" * / Input type=password, placeholder="Min. 8 characters"
  - Button: "Create account" (variant=primary, size=lg, full-width)
Data source: POST /api/v1/install/admin { name, email, password, appName, appUrl }
Actions: "Create account" → creates admin user, seeds system settings, advances to Step 4
Empty state: n/a
Loading state: Button spinner + "Creating account..."

---

SECTION: Step 4 — Complete
Position: inside card (p-6)
Component(s): Button
Content:
  - Icon: CheckCircle (48px, text-success, centered)
  - Heading: "Installation complete!" (text-xl font-bold, centered)
  - Body: "WebSwiftAI has been successfully installed. You can now sign in with your admin account." (text-sm text-secondary, centered)
  - Summary:
    - "App name: [appName]"
    - "App URL: [appUrl]"
    - "Admin email: [email]"
  - Button: "Go to sign in" (variant=primary, size=lg, full-width) → /login
Data source: POST /api/v1/install/complete (marks installation complete)
Actions: "Go to sign in" → /login
Empty state: n/a
Loading state: n/a

---

SECTION: Already Installed State
Position: full page (shown when INSTALLER_ENABLED=false)
Component(s): Card (flat)
Content:
  - Icon: Lock (48px, text-tertiary, centered)
  - Heading: "Already installed" (text-xl font-bold, centered)
  - Body: "This installation has already been completed. The setup wizard is disabled." (text-sm text-secondary, centered)
  - Button: "Go to sign in" (variant=primary) → /login
Data source: GET /api/v1/install/status (returns 403)
Actions: "Go to sign in" → /login
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE: This IS the first-time experience — the entire page is for first-time setup.

RESPONSIVE BEHAVIOR: Card is full-width on mobile. Same as auth pages.

---

--- PAGE: Published Project Hosting
Route: /p/[subdomain]/[...path]
File: apps/web/app/p/[subdomain]/[...path]/page.tsx
Module: 1.5.2 — PublishingSystem
Sprint: Sprint 5
Layout: None (serves raw built project files)
Auth: Public (or private if project.publishedVisibility=private)
Stitch: published_site_404/ (404 state only)
---

PURPOSE: Serve the user's published website to visitors. This route handles all paths under a subdomain, enabling SPA routing for the built project.

NAVIGATION:
  Breadcrumb: none (this is the user's website, not the platform UI)
  Back link: none
  Page tabs: none

---

SECTION: Project File Server
Position: full page
Component(s): none (server component, no platform UI)
Content:
  - Fetches built project files from R2/local storage for the given subdomain
  - Injects __APP_CONFIG__ script tag into index.html:
    ```html
    <script>
      window.__APP_CONFIG__ = {
        projectId: "uuid",
        apiUrl: "https://api.yourdomain.com",
        storageUrl: "https://storage.yourdomain.com"
      };
    </script>
    ```
  - Serves index.html for all paths (SPA routing — all paths return index.html)
  - Sets correct Content-Type headers for static assets (JS, CSS, images)
  - Private project: if project.publishedVisibility=private and user is not the owner, returns 403 page
Data source: R2/local storage (project build output), GET /api/v1/projects/:id/publish/status
Actions: none (static file serving)
Empty state:
  - Subdomain not found: 404 page with "This website doesn't exist or has been unpublished." + link to platform homepage
  - Project unpublished: 404 page with same message
  - Private project (unauthorized): 403 page with "This website is private."
Loading state: n/a (server-rendered)

---

SECTION: 404 State (subdomain not found)
Position: full page
Component(s): none
Content:
  - Platform logo (small, top-left)
  - Centered content:
    - "404" (text-6xl font-bold text-tertiary)
    - "Website not found" (text-2xl font-bold)
    - "This website doesn't exist or has been unpublished." (text-sm text-secondary)
    - Link: "Build your own website →" → platform homepage (/)
Data source: none
Actions: Link → /
Empty state: n/a
Loading state: n/a

---

FIRST-TIME USER EXPERIENCE: No difference — this is a public-facing page for the user's website visitors.

RESPONSIVE BEHAVIOR: The built project handles its own responsive behavior. The platform has no control over the layout of the served website.

---

---

# COMPONENT USAGE FREQUENCY TABLE

Components sorted by usage count across all 40 pages. Reveals which components need the most design polish and testing.

| Component | Pages used on | Count |
|---|---|---|
| Button | /login, /register, /forgot-password, /reset-password, /verify-email, /dashboard, /dashboard/create, /dashboard/projects/[id]/settings, /dashboard/chat/[projectId], /dashboard/files/[projectId], /dashboard/billing, /dashboard/billing/plans, /dashboard/referral, /dashboard/settings, /dashboard/settings/ai, /dashboard/settings/notifications, /admin, /admin/users, /admin/users/[id], /admin/plans, /admin/ai-builders, /admin/ai-providers, /admin/subscriptions, /admin/transactions, /admin/plugins, /admin/templates, /admin/languages, /admin/referrals, /admin/cronjobs, /admin/settings, /, /pricing, /install | 33 |
| Input | /login, /register, /forgot-password, /reset-password, /dashboard/create, /dashboard/projects/[id]/settings, /dashboard/chat/[projectId], /dashboard/files/[projectId], /dashboard/billing/plans, /dashboard/settings, /dashboard/settings/ai, /admin/users, /admin/users/[id], /admin/plans, /admin/subscriptions, /admin/transactions, /admin/settings, /install | 18 |
| Badge | /dashboard, /dashboard/chat/[projectId], /dashboard/billing, /dashboard/billing/plans, /admin, /admin/users, /admin/users/[id], /admin/plans, /admin/ai-builders, /admin/ai-providers, /admin/subscriptions, /admin/transactions, /admin/plugins, /admin/templates, /admin/cronjobs, /, /pricing | 17 |
| Card | /login, /register, /forgot-password, /reset-password, /verify-email, /dashboard, /dashboard/billing, /dashboard/referral, /admin, /admin/ai-builders, /admin/ai-providers, /admin/plugins, /admin/templates, /admin/settings, /, /pricing, /install | 17 |
| DataTable | /admin/users, /admin/users/[id], /admin/subscriptions, /admin/transactions, /admin/templates, /admin/referrals, /admin/cronjobs, /dashboard/billing, /dashboard/files/[projectId], /dashboard/settings/notifications | 10 |
| Select | /dashboard/create, /dashboard/projects/[id]/settings, /dashboard/billing/plans, /dashboard/settings, /dashboard/settings/ai, /admin/users, /admin/plans, /admin/subscriptions, /admin/transactions, /admin/settings | 10 |
| StatsCard | /admin, /dashboard/referral, /admin/referrals | 3 |
| Textarea | /dashboard/create, /dashboard/projects/[id]/settings, /dashboard/chat/[projectId], /dashboard/settings, /dashboard/settings/ai, /admin/plans, /admin/settings | 7 |
| Switch | /dashboard/settings/ai, /admin/languages, /admin/plugins, /admin/settings | 4 |
| Avatar | /dashboard/settings, /admin/users, /admin/users/[id], /admin/subscriptions, /admin/transactions, /admin/referrals | 6 |
| Separator | /login, /register | 2 |
| Skeleton | /dashboard, /dashboard/chat/[projectId], /dashboard/billing, /dashboard/billing/plans, /admin, /admin/users, /admin/subscriptions, /admin/transactions, /admin/plugins, /admin/templates, /admin/languages, /admin/referrals, /admin/cronjobs | 13 |
| ScrollArea | /dashboard/chat/[projectId] | 1 |
| Tooltip | /dashboard/chat/[projectId] | 1 |
| Progress | /dashboard/billing, /dashboard/settings | 2 |
| Tabs | /dashboard/settings, /dashboard/settings/ai, /dashboard/settings/notifications, /admin/settings | 4 |
| Dialog/Modal | /dashboard, /dashboard/projects/[id]/settings, /dashboard/billing/plans, /admin/users, /admin/plans, /admin/plugins, /admin/templates, /admin/transactions | 8 |
| DropdownMenu | /dashboard, /admin/users, /admin/subscriptions, /admin/transactions | 4 |
| ChatMessage | /dashboard/chat/[projectId] | 1 |
| ThinkingMessage | /dashboard/chat/[projectId] | 1 |
| ToolCallMessage | /dashboard/chat/[projectId] | 1 |
| ActionMessage | /dashboard/chat/[projectId] | 1 |
| AssistantMessage | /dashboard/chat/[projectId] | 1 |
| UserMessage | /dashboard/chat/[projectId] | 1 |
| ErrorMessage | /dashboard/chat/[projectId] | 1 |
| ActivityMessage | /dashboard/chat/[projectId] | 1 |
| PreviewFrame | /dashboard/chat/[projectId] | 1 |
| PreviewInspector | /dashboard/chat/[projectId] | 1 |
| ProjectSettingsPanel | /dashboard/chat/[projectId] | 1 |
| CreditDisplay | /dashboard/chat/[projectId] | 1 |
| FileAttachment | /dashboard/chat/[projectId] | 1 |
| ProjectCard | /dashboard | 1 |
| ProjectGrid | /dashboard | 1 |
| TemplateSelector | /dashboard/create | 1 |
| PlanCard | /dashboard/billing/plans, /pricing, / | 3 |
| PaymentMethodSelector | /dashboard/billing/plans | 1 |
| BankTransferInstructions | /dashboard/billing/plans | 1 |
| InvoiceDownload | /dashboard/billing | 1 |
| SettingsTabs | /dashboard/settings, /dashboard/settings/ai, /dashboard/settings/notifications, /admin/settings | 4 |
| UserActionsMenu | /admin/users | 1 |
| PluginConfigModal | /admin/plugins | 1 |
| PlanForm | /admin/plans | 1 |
| CronLogViewer | /admin/cronjobs | 1 |
| Sidebar | All dashboard pages | 12 |
| AdminSidebar | All admin pages | 14 |
| Topbar | All dashboard pages | 12 |
| NotificationBell | All dashboard pages | 12 |
| Navbar | /, /pricing, /privacy | 3 |
| Footer | /, /pricing, /privacy | 3 |
| HeroSection | / | 1 |
| FeaturesSection | / | 1 |
| PricingSection | / | 1 |
| TestimonialsSection | / | 1 |
| FaqSection | /, /pricing | 2 |
| StatsSection | / | 1 |
| CtaSection | / | 1 |
| CookieConsent | /, /pricing, /privacy | 3 |
| LanguageSwitcher | All pages (dashboard + marketing) | 15 |

---

# NAVIGATION MAP

Primary user journey:
```
/login → /dashboard → /dashboard/create → /dashboard/chat/[id] → (publish) → /p/[subdomain]
                    ↓
              /dashboard/projects/[id]/settings
              /dashboard/files/[projectId]
              /dashboard/billing → /dashboard/billing/plans → (subscribe) → /dashboard/billing
              /dashboard/referral
              /dashboard/settings → /dashboard/settings/ai
                                  → /dashboard/settings/notifications
```

Admin journey:
```
/login (admin) → /admin → /admin/users → /admin/users/[id]
                        → /admin/plans
                        → /admin/ai-builders
                        → /admin/ai-providers
                        → /admin/subscriptions
                        → /admin/transactions
                        → /admin/plugins
                        → /admin/templates
                        → /admin/languages
                        → /admin/referrals
                        → /admin/cronjobs
                        → /admin/landing
                        → /admin/settings
```

Billing journey:
```
/dashboard/billing → /dashboard/billing/plans → (Stripe) → Stripe Checkout → /dashboard/billing
                                              → (PayPal) → PayPal → /dashboard/billing
                                              → (Bank Transfer) → pending → admin approves → /dashboard/billing
                                              → (Referral Credits) → immediate → /dashboard/billing
```

Auth journey:
```
/register → /verify-email → /dashboard
/login → /dashboard
/forgot-password → (email) → /reset-password → /login
(deletion scheduled email) → /account/cancel-deletion → /login
```

First-run journey:
```
/install (step 1: welcome) → (step 2: database) → (step 3: admin account) → (step 4: complete) → /login
```

Published site journey:
```
/dashboard/chat/[id] → (publish) → /p/[subdomain] (visitor-facing)
                                 → custom domain (visitor-facing, after DNS setup)
```

Marketing pages:
```
/ → /pricing → /dashboard/billing/plans
/ → /privacy (static)
/ → /terms (static)
```

System pages:
```
/maintenance (shown to non-admin users when maintenance mode is enabled)
```

---

# DATA DEPENDENCY SUMMARY

For each page that loads data, the API endpoints that must be ready before the page can be tested.

| Page | Required API Endpoints |
|---|---|
| /login | POST /api/v1/auth/login |
| /register | POST /api/v1/auth/register |
| /forgot-password | POST /api/v1/auth/forgot-password |
| /reset-password | POST /api/v1/auth/reset-password |
| /verify-email | POST /api/v1/auth/verify-email, POST /api/v1/auth/resend-verification |
| /dashboard | GET /api/v1/projects, GET /api/v1/auth/me |
| /dashboard/create | GET /api/v1/templates, POST /api/v1/projects |
| /dashboard/projects/[id] | GET /api/v1/projects/:id |
| /dashboard/projects/[id]/settings | GET /api/v1/projects/:id, PUT /api/v1/projects/:id, GET /api/v1/projects/:id/domain, PUT /api/v1/projects/:id/subdomain, DELETE /api/v1/projects/:id, DELETE /api/v1/projects/:id/chat/history |
| /dashboard/chat/[projectId] | GET /api/v1/projects/:id, GET /api/v1/projects/:id/chat/history, POST /api/v1/projects/:id/chat/message, POST /api/v1/projects/:id/build/stop, GET /api/v1/projects/:id/build-credits, Socket.io session room |
| /dashboard/files/[projectId] | GET /api/v1/projects/:id/files, POST /api/v1/projects/:id/files/upload-url, DELETE /api/v1/projects/:id/files/:fileId |
| /dashboard/billing | GET /api/v1/billing/subscription, GET /api/v1/billing/transactions, GET /api/v1/auth/me, POST /api/v1/billing/portal, GET /api/v1/billing/invoice/:id |
| /dashboard/billing/plans | GET /api/v1/billing/plans, POST /api/v1/billing/subscribe/:planId |
| /dashboard/referral | GET /api/v1/referral/code, POST /api/v1/referral/code/generate, GET /api/v1/referral/stats |
| /dashboard/settings | GET /api/v1/profile, PUT /api/v1/profile, POST /api/v1/profile/avatar, DELETE /api/v1/profile/avatar, PUT /api/v1/profile/password, POST /api/v1/profile/export-data, POST /api/v1/profile/request-deletion |
| /dashboard/settings/ai | GET /api/v1/profile/ai-settings, PUT /api/v1/profile/ai-settings |
| /dashboard/settings/notifications | GET /api/v1/profile/notifications, POST /api/v1/profile/notifications/read, DELETE /api/v1/profile/notifications/:id |
| /admin | GET /api/v1/admin/stats/overview |
| /admin/users | GET /api/v1/admin/users, POST /api/v1/admin/users, PUT /api/v1/admin/users/:id, POST /api/v1/admin/users/:id/suspend, POST /api/v1/admin/users/:id/impersonate, POST /api/v1/admin/users/:id/build-credits/adjust |
| /admin/users/[id] | GET /api/v1/admin/users/:id, PUT /api/v1/admin/users/:id, GET /api/v1/admin/subscriptions (filtered), POST /api/v1/admin/users/:id/build-credits/adjust |
| /admin/plans | GET /api/v1/admin/plans, POST /api/v1/admin/plans, PUT /api/v1/admin/plans/:id, DELETE /api/v1/admin/plans/:id, PUT /api/v1/admin/plans/reorder |
| /admin/ai-builders | GET /api/v1/admin/builders, POST /api/v1/admin/builders, PUT /api/v1/admin/builders/:id, DELETE /api/v1/admin/builders/:id |
| /admin/ai-providers | GET /api/v1/admin/ai-providers, POST /api/v1/admin/ai-providers, PUT /api/v1/admin/ai-providers/:id, DELETE /api/v1/admin/ai-providers/:id, POST /api/v1/admin/ai-providers/:id/test |
| /admin/subscriptions | GET /api/v1/admin/subscriptions, PUT /api/v1/admin/subscriptions/:id |
| /admin/transactions | GET /api/v1/admin/transactions, POST /api/v1/admin/transactions/:id/approve, POST /api/v1/admin/transactions/:id/reject, GET /api/v1/billing/invoice/:id |
| /admin/plugins | GET /api/v1/admin/plugins, POST /api/v1/admin/plugins/:slug/activate, POST /api/v1/admin/plugins/:slug/deactivate, PUT /api/v1/admin/plugins/:slug/config |
| /admin/templates | GET /api/v1/admin/templates, POST /api/v1/admin/templates, PUT /api/v1/admin/templates/:id, DELETE /api/v1/admin/templates/:id |
| /admin/languages | GET /api/v1/admin/languages, PUT /api/v1/admin/languages/:id |
| /admin/referrals | GET /api/v1/admin/referrals |
| /admin/cronjobs | GET /api/v1/admin/cronjobs, GET /api/v1/admin/cronjobs/:name/logs |
| /admin/landing | GET /api/v1/admin/landing/sections, PUT /api/v1/admin/landing/sections/:id, GET /api/v1/admin/landing/sections/:id/content, PUT /api/v1/admin/landing/sections/:id/content, GET /api/v1/admin/landing/sections/:id/items, POST /api/v1/admin/landing/sections/:id/items, PUT /api/v1/admin/landing/sections/:id/items, DELETE /api/v1/admin/landing/sections/:id/items/:itemKey |
| /admin/settings | GET /api/v1/admin/settings, PUT /api/v1/admin/settings/general, PUT /api/v1/admin/settings/email, PUT /api/v1/admin/settings/ai, PUT /api/v1/admin/settings/billing, PUT /api/v1/admin/settings/auth, PUT /api/v1/admin/settings/domains, PUT /api/v1/admin/settings/gdpr, PUT /api/v1/admin/settings/referral, PUT /api/v1/admin/settings/integrations |
| / | GET /api/v1/landing, GET /api/v1/billing/plans |
| /pricing | GET /api/v1/billing/plans |
| /privacy | none (static) |
| /install | GET /api/v1/install/status, POST /api/v1/install/database, POST /api/v1/install/admin, POST /api/v1/install/complete |
| /p/[subdomain]/[...path] | R2/storage (project build output), GET /api/v1/projects/:id/publish/status |
| /account/cancel-deletion | POST /api/v1/profile/cancel-deletion |
| /terms | none (static) |
| /maintenance | GET /api/v1/system/status |

