# R&D Future Features

Features identified from stitch designs that are not implemented and require future R&D.

---

## [RND-001] Reset Security Keys / 2FA Management

**Stitch reference:** `stich_designs/stitch_page_content_ui_sections_map_doc14/admin_user_detail_reset_keys_modal/`

**What the stitch shows:**
- Admin modal to invalidate a user's 2FA (TOTP) and security keys
- Confirms action before wiping 2FA credentials
- Shows current 2FA status (App Auth / SMS / None)

**Why not implemented:**
- No 2FA/TOTP system exists anywhere in the codebase or schema
- `User` model has no `totpSecret`, `twoFactorEnabled`, `backupCodes` fields
- No sprint plan includes 2FA implementation

**What would be required to implement:**
1. DB migration: add `totpSecret`, `twoFactorEnabled`, `backupCodes` to `User` model
2. TOTP library (e.g. `otplib`) for secret generation and verification
3. QR code generation endpoint for setup flow
4. Backup codes generation and hashing
5. Admin endpoint: `POST /api/v1/admin/users/:id/reset-security-keys` — clears `totpSecret`, sets `twoFactorEnabled = false`, invalidates all Redis sessions
6. Frontend: setup flow for users, admin reset modal

**Current UI state:**
- "Reset Security Keys" button is visible on `/admin/users/[id]` but disabled
- Marked with an `R&D` badge and tooltip: "2FA not implemented — R&D Sprint 6+"

**Suggested sprint:** Sprint 6 or post-launch
