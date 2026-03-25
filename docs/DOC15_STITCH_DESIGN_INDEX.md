# Document 15: Stitch Design Index
## Version: 1.0
## Purpose: Maps every Stitch design file to its spec documents and implementation module.
## Rule: Every implementation task in DOC12 must open the Stitch HTML before writing code.
## Path prefix: stich_designs/stitch_page_content_ui_sections_map_doc14/

---

## HOW TO USE THIS DOCUMENT

When implementing any screen:
1. Find the screen in this index
2. Open the Stitch folder listed
3. Read screen.png to understand the visual design
4. Read code.html to use as the HTML/CSS implementation reference
5. Implement the React component following the Stitch code, using DOC13 tokens

The Stitch code.html is the fastest path to correct implementation. Do not rebuild from scratch what Stitch already designed.

---

## PHASE 1 SCREENS

| Stitch Folder | Route / Screen | DOC14 Page | DOC12 Module | Sprint |
|---|---|---|---|---|
| login_page | /login | Page 1 | 1.1.5 NextAuthSetup | Sprint 1 |
| login_session_expired | /login?expired=true | Page 1 (session expired state) | 1.1.5 NextAuthSetup | Sprint 1 |
| register_page | /register | Page 2 | 1.1.5 NextAuthSetup | Sprint 1 |
| forgot_password_page | /forgot-password | Page 3 | 1.2.1 EmailVerification | Sprint 2 |
| forgot_password_success | /forgot-password (success state) | Page 3 | 1.2.1 EmailVerification | Sprint 2 |
| reset_password_page | /reset-password | Page 4 | 1.2.1 EmailVerification | Sprint 2 |
| reset_password_invalid_token | /reset-password (invalid token state) | Page 4 | 1.2.1 EmailVerification | Sprint 2 |
| reset_password_success | /reset-password (success state) | Page 4 | 1.2.1 EmailVerification | Sprint 2 |
| verify_email_page | /verify-email (processing state) | Page 5 | 1.2.1 EmailVerification | Sprint 2 |
| verify_email_success | /verify-email (success state) | Page 5 | 1.2.1 EmailVerification | Sprint 2 |
| verify_email_error | /verify-email (error state) | Page 5 | 1.2.1 EmailVerification | Sprint 2 |
| account_recovery_flow | /account/cancel-deletion | DOC14 cancel deletion page | 1.6.4 GdprCompliance | Sprint 6 |
| dashboard_project_list | /dashboard | Page 6 | 1.4.1 ProjectsCRUD | Sprint 4 |
| create_project | /dashboard/create | Page 7 | 1.4.1 ProjectsCRUD | Sprint 4 |
| project_settings | /dashboard/projects/[id]/settings | Page 9 | 1.4.1 ProjectsCRUD | Sprint 4 |
| builder_chat | /dashboard/chat/[projectId] | Page 10 (original) | 1.4.10 ChatUI | Sprint 4 |
| builder_chat_updated | /dashboard/chat/[projectId] | Page 10 (with suggestion chips + credit display) | 1.4.10 ChatUI | Sprint 4 |
| project_files | /dashboard/files/[projectId] | Page 11 | 1.4.3 FileManagerUI | Sprint 4 |
| billing | /dashboard/billing | Page 12 | 1.3.3 StripePayments | Sprint 3 |
| plans | /dashboard/billing/plans | Page 13 | 1.3.3 StripePayments | Sprint 3 |
| referrals | /dashboard/referral | Page 14 | 1.6.1 ReferralSystem | Sprint 6 |
| profile_settings | /dashboard/settings | Page 15 | 1.2.3 UserProfile | Sprint 2 |
| ai_settings | /dashboard/settings/ai (original) | Page 16 | 1.2.3 UserProfile | Sprint 2 |
| ai_settings_updated | /dashboard/settings/ai (with ZhipuAI + credit badges) | Page 16 | 1.2.3 UserProfile | Sprint 2 |
| notifications | /dashboard/settings/notifications | Page 17 | 1.6.3 InAppNotifications | Sprint 6 |
| admin_overview | /admin (without charts) | Page 18 | 1.2.4 AdminScaffold | Sprint 2 |
| admin_overview_with_analytics | /admin (with revenue + builds charts) | Page 18 | 1.2.4 AdminScaffold | Sprint 2 |
| admin_users | /admin/users | Page 19 | 1.2.5 AdminUsers | Sprint 2 |
| admin_user_detail | /admin/users/[id] | Page 20 | 1.2.5 AdminUsers | Sprint 2 |
| admin_landing_editor | /admin/landing | DOC14 admin landing editor | 1.2.8 AdminLandingEditor | Sprint 2 |
| admin_landing_editor_impersonation_active | /admin/landing (with impersonation banner) | DOC14 impersonation banner state | 1.2.8 + 1.2.5 | Sprint 2 |
| admin_plans | /admin/plans | Page 21 | 1.3.1 AdminPlans | Sprint 3 |
| admin_ai_builders | /admin/ai-builders | Page 22 | 1.4.11 AdminAiConfig | Sprint 4 |
| admin_ai_providers | /admin/ai-providers | Page 23 | 1.4.11 AdminAiConfig | Sprint 4 |
| admin_subscriptions | /admin/subscriptions | Page 24 | 1.3.5 BankTransferPayments | Sprint 3 |
| admin_transactions | /admin/transactions | Page 25 | 1.3.5 BankTransferPayments | Sprint 3 |
| admin_plugins | /admin/plugins | Page 26 | 1.3.2 PluginSystem | Sprint 3 |
| admin_templates | /admin/templates | Page 27 | 1.4.11 AdminAiConfig | Sprint 4 |
| admin_languages | /admin/languages | Page 28 | 1.6.5 MultiLanguage | Sprint 6 |
| admin_referrals | /admin/referrals | Page 29 | 1.6.1 ReferralSystem | Sprint 6 |
| admin_cron_jobs | /admin/cronjobs | Page 30 | 1.6.7 BackgroundJobs | Sprint 6 |
| admin_settings | /admin/settings | Page 31 | 1.2.6 SystemSettings | Sprint 2 |
| landing_page | / | Page 32 | 1.6.6 LandingPage | Sprint 6 |
| pricing_page | /pricing | Page 33 | 1.6.6 LandingPage | Sprint 6 |
| privacy_policy | /privacy | Page 34 | 1.6.6 LandingPage | Sprint 6 |
| terms_of_service | /terms | DOC14 terms page | 1.6.6 LandingPage | Sprint 6 |
| installer_welcome_step_1 | /install (step 1) | Page 35 step 1 | 1.2.7 InstallerWizard | Sprint 2 |
| installer_database_step_2 | /install (step 2) | Page 35 step 2 | 1.2.7 InstallerWizard | Sprint 2 |
| installer_admin_step_3 | /install (step 3) | Page 35 step 3 | 1.2.7 InstallerWizard | Sprint 2 |
| installer_complete_step_4 | /install (step 4) | Page 35 step 4 | 1.2.7 InstallerWizard | Sprint 2 |
| published_site_404 | /p/[subdomain] (404 state) | Page 36 | 1.5.2 PublishingSystem | Sprint 5 |
| maintenance_mode | /maintenance | DOC14 maintenance page | 1.2.6 SystemSettings | Sprint 2 |
| system_maintenance | /maintenance (variant) | DOC14 maintenance page | 1.2.6 SystemSettings | Sprint 2 |
| onboarding_flow | /dashboard (first-time user) | DOC14 first-time UX | Phase 2 | Phase 2 |
| announcement_bar_topbar | Dashboard topbar component | DOC14 impersonation/announcement | Phase 2 | Phase 2 |
| mobile_navigation_drawer | Mobile sidebar component | DOC13 §8.2 | Phase 2 | Phase 2 |

---

## PHASE 2 SCREENS

| Stitch Folder | Screen | DOC12 Phase 2 Module | Notes |
|---|---|---|---|
| global_audit_log | /admin/audit-log | Phase 2 — Global Admin Audit | Not in Phase 1 |
| global_search_results | /search | Phase 2 — Global Search | Not in Phase 1 |
| revenue_analytics_deep_dive | /admin/analytics | Phase 2 — Revenue Analytics | Not in Phase 1 |
| ai_cost_monitor | /admin/ai-costs | Phase 2 — AI Cost Monitor | Not in Phase 1 |
| advanced_code_editor_overlay | Builder overlay | Phase 2 — Code Editor | Not in Phase 1 |
| ai_builder_diff_viewer | Builder overlay | Phase 2 — Diff View | Not in Phase 1 |
| deployment_logs | /dashboard/projects/[id]/logs | Phase 2 — Deployment Logs | Not in Phase 1 |
| site_analytics | /dashboard/projects/[id]/analytics | Phase 2 — Site Analytics | Not in Phase 1 |
| team_management | /dashboard/team | Phase 2 — Team Collab | Not in Phase 1 |
| interactive_prototype_viewer | Dev tool | Internal reference only | Not a product page |

---

## EMAIL TEMPLATE DESIGNS

| Stitch Folder | Template File | DOC12 Module | Sprint |
|---|---|---|---|
| welcome_email_template | packages/email-templates/src/welcome.tsx | 1.6.2 EmailTemplates | Sprint 2 |
| password_reset_email_template | packages/email-templates/src/account-deletion-scheduled.tsx (or similar) | 1.6.2 EmailTemplates | Sprint 6 |
| build_complete_notification_template | packages/email-templates/src/build-complete.tsx (new) | 1.6.2 EmailTemplates | Sprint 6 |
| subscription_invoice_template | packages/email-templates/src/payment-completed.tsx | 1.6.2 EmailTemplates | Sprint 6 |

---

## COMPONENT REFERENCE DESIGNS

| Stitch Folder | Purpose | Use in |
|---|---|---|
| ai_component_library | Component design system reference | DOC13 implementation |
| component_library_reference | shadcn/ui component patterns | DOC13 implementation |
| component_library_vol._2 | Extended component patterns | DOC13 implementation |
| webswiftai_lumina | Brand/theme variant | DESIGN.md — read before theming |

---

## IMPLEMENTATION RULE

Every developer working on a screen MUST:
1. Open this index to find the Stitch folder for their screen
2. Open `[folder]/screen.png` — understand the visual before writing any JSX
3. Open `[folder]/code.html` — extract component structure, class names, and layout
4. Implement using DOC13 CSS custom properties (not Stitch's hardcoded values)
5. Cross-check against DOC14 for content and copy

The hierarchy of truth:
  Stitch screen.png → visual appearance (what it looks like)
  Stitch code.html → structure and layout (how it's built)
  DOC13 → token names and design system (variable names to use)
  DOC14 → content, copy, and data sources (what it contains)
