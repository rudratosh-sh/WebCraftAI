# Sprint 2 — Page to Stitch Design Mapping

> All Sprint 2 frontend pages, their source stitch design folder(s), and design match status.
> Based on: .kiro/specs/sprint-2/tasks.md, stich_designs/ directory, DOC14_PAGE_CONTENT.md

---

Who	Email	Password
Admin	admin@webswiftai.local	admin123!
Regular user	test@example.com	Password123!
Suspended user	testaudit@example.com	Password123!


## Auth Pages — `apps/web/app/(auth)/`

| Page | File | Stitch Design Folder(s) | Status |
|---|---|---|---|
| Forgot Password | `app/(auth)/forgot-password/page.tsx` | `forgot_password_page/` (form state) + `forgot_password_success/` (success state) | Built |
| Reset Password | `app/(auth)/reset-password/page.tsx` | `reset_password_page/` (form) + `reset_password_invalid_token/` (invalid state) + `reset_password_success/` (success state) | Built |
| Verify Email | `app/(auth)/verify-email/page.tsx` | `verify_email_page/` (processing state) + `verify_email_success/` + `verify_email_error/` | Built |

**Auth pages NOT in Sprint 2 scope (Sprint 1, listed for completeness):**

| Page | File | Stitch Design Folder(s) |
|---|---|---|
| Login | `app/(auth)/login/page.tsx` | `login_page/` + `login_session_expired/` (session expired variant) |
| Register | `app/(auth)/register/page.tsx` | `register_page/` |

---

## Dashboard — User Settings

| Page | File | Stitch Design Folder(s) | Status |
|---|---|---|---|
| Profile Settings | `app/dashboard/settings/page.tsx` | `profile_settings/` | Built |
| AI Settings | `app/dashboard/settings/ai/page.tsx` | `ai_settings_updated/` (PRIMARY) — `ai_settings/` is the older version, `ai_settings_updated/` is the one used | Built |

---

## Admin Pages — `apps/web/app/admin/`

| Page | File | Stitch Design Folder(s) | Status |
|---|---|---|---|
| Admin Overview | `app/admin/page.tsx` | `admin_overview_with_analytics/` (PRIMARY) — `admin_overview/` is the simpler version without charts | Built |
| Admin Users List | `app/admin/users/page.tsx` | `admin_users/` | Built |
| Admin User Detail | `app/admin/users/[id]/page.tsx` | `admin_user_detail/` | Built |
| Admin Settings | `app/admin/settings/page.tsx` | `admin_settings/` | Built |
| Admin Landing Editor | `app/admin/landing/page.tsx` | `admin_landing_editor/` | Built |

**Admin component with stitch reference:**

| Component | File | Stitch Design Folder(s) | Status |
|---|---|---|---|
| Impersonation Banner | `components/admin/ImpersonationBanner.tsx` | `admin_landing_editor_impersonation_active/` | Built |

---

## Installer — `apps/web/app/install/`

| Page | File | Stitch Design Folder(s) | Status |
|---|---|---|---|
| Installer Wizard | `app/install/page.tsx` | `installer_welcome_step_1/` (Step 1) + `installer_database_step_2/` (Step 2) + `installer_admin_step_3/` (Step 3) + `installer_complete_step_4/` (Step 4) | Built — rewritten to match all 4 stitch designs |

---

## Maintenance — `apps/web/app/maintenance/`

| Page | File | Stitch Design Folder(s) | Status |
|---|---|---|---|
| Maintenance Mode | `app/maintenance/page.tsx` | `maintenance_mode/` | Built |

---

## Stitch Designs Used in Sprint 2 — Complete List

| Stitch Folder | Used By |
|---|---|
| `forgot_password_page/` | `app/(auth)/forgot-password/page.tsx` — form state |
| `forgot_password_success/` | `app/(auth)/forgot-password/page.tsx` — success state |
| `reset_password_page/` | `app/(auth)/reset-password/page.tsx` — form state |
| `reset_password_invalid_token/` | `app/(auth)/reset-password/page.tsx` — invalid/expired token state |
| `reset_password_success/` | `app/(auth)/reset-password/page.tsx` — success state |
| `verify_email_page/` | `app/(auth)/verify-email/page.tsx` — processing state |
| `verify_email_success/` | `app/(auth)/verify-email/page.tsx` — success state |
| `verify_email_error/` | `app/(auth)/verify-email/page.tsx` — error state |
| `profile_settings/` | `app/dashboard/settings/page.tsx` |
| `ai_settings_updated/` | `app/dashboard/settings/ai/page.tsx` |
| `admin_overview_with_analytics/` | `app/admin/page.tsx` |
| `admin_users/` | `app/admin/users/page.tsx` |
| `admin_user_detail/` | `app/admin/users/[id]/page.tsx` |
| `admin_settings/` | `app/admin/settings/page.tsx` |
| `admin_landing_editor/` | `app/admin/landing/page.tsx` |
| `admin_landing_editor_impersonation_active/` | `components/admin/ImpersonationBanner.tsx` |
| `installer_welcome_step_1/` | `app/install/page.tsx` — Step 1 |
| `installer_database_step_2/` | `app/install/page.tsx` — Step 2 |
| `installer_admin_step_3/` | `app/install/page.tsx` — Step 3 |
| `installer_complete_step_4/` | `app/install/page.tsx` — Step 4 |
| `maintenance_mode/` | `app/maintenance/page.tsx` |

**Total stitch designs consumed in Sprint 2: 21**

---

## Stitch Designs Available But NOT Used in Sprint 2

These exist in the stitch folder and are mapped to future sprints:

| Stitch Folder | Planned Sprint |
|---|---|
| `login_page/` + `login_session_expired/` | Sprint 1 (already built) |
| `register_page/` | Sprint 1 (already built) |
| `dashboard_project_list/` | Sprint 4 |
| `create_project/` | Sprint 4 |
| `builder_chat/` + `builder_chat_updated/` | Sprint 4 |
| `ai_builder_diff_viewer/` | Sprint 4 |
| `advanced_code_editor_overlay/` | Sprint 4 |
| `project_files/` + `project_settings/` | Sprint 4 |
| `deployment_logs/` | Sprint 4 |
| `ai_cost_monitor/` | Sprint 4 |
| `billing/` + `plans/` + `pricing_page/` | Sprint 3 |
| `admin_plans/` + `admin_subscriptions/` + `admin_transactions/` | Sprint 3 |
| `admin_ai_providers/` + `admin_ai_builders/` | Sprint 4 |
| `admin_templates/` + `admin_languages/` | Sprint 4/6 |
| `admin_referrals/` | Sprint 6 |
| `admin_cron_jobs/` | Sprint 6 |
| `referrals/` | Sprint 6 |
| `notifications/` | Sprint 6 |
| `site_analytics/` | Sprint 5 |
| `global_audit_log/` | Sprint 6 |
| `onboarding_flow/` | Sprint 4 |
| `team_management/` | Future |
| `global_search_results/` | Future |
| `published_site_404/` | Sprint 5 |
| `system_maintenance/` | Sprint 6 |
| `landing_page/` | Sprint 6 |
| `privacy_policy/` + `terms_of_service/` | Sprint 6 |
| `welcome_email_template/` + `password_reset_email_template/` + `build_complete_notification_template/` + `subscription_invoice_template/` | Sprint 2 (email templates — packages/email-templates) |
| `mobile_navigation_drawer/` + `announcement_bar_topbar/` | Sprint 4/5 |
| `interactive_prototype_viewer/` | Sprint 4 |
| `ai_component_library/` + `component_library_reference/` + `component_library_vol._2/` | Sprint 4 |
| `revenue_analytics_deep_dive/` | Sprint 3/6 |
| `ai_settings/` | Superseded by `ai_settings_updated/` |

*No code. Reference document only.*
