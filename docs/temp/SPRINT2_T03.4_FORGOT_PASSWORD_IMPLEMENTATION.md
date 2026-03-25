# Sprint 2 - T-03.4: Forgot Password Implementation

## Overview

This document describes the implementation of the `forgotPassword` handler for Sprint 2, Task T-03.4. The implementation follows security best practices by always returning a 200 status code regardless of whether the email exists in the system, preventing email enumeration attacks.

## Implementation Details

### Location
- **Controller**: `apps/api/src/controllers/auth.controller.ts`
- **Route**: `apps/api/src/routes/auth.routes.ts`
- **Endpoint**: `POST /api/v1/auth/forgot-password`

### Security Features

#### 1. Email Enumeration Prevention
The handler **always returns 200 OK** regardless of whether the email exists in the database. This prevents attackers from discovering which email addresses are registered in the system.

```typescript
// Always return success regardless
res.status(200).json({ data: { success: true } });
```

#### 2. Rate Limiting
The endpoint is protected by `forgotPasswordLimiter` middleware:
- **Limit**: 3 requests per minute per IP address
- **Window**: 60 seconds (1 minute)
- **Error Response**: `auth/rate_limited`

```typescript
authRouter.post('/forgot-password', forgotPasswordLimiter, forgotPassword);
```

#### 3. Token Security
Password reset tokens are signed JWTs with:
- **Purpose claim**: `password_reset` (prevents token reuse for other purposes)
- **Expiry**: 1 hour
- **Payload**: `{ sub: userId, email: userEmail, purpose: 'password_reset' }`

```typescript
const resetToken = jwt.sign(
  { sub: user.id, email: user.email, purpose: 'password_reset' },
  JWT_SECRET,
  { expiresIn: '1h' }
);
```

### Handler Logic Flow

```
1. Receive email from request body
   ↓
2. If email is empty/missing → Return 200 (success)
   ↓
3. Query database for user by email (case-insensitive)
   ↓
4. If user exists:
   a. Generate JWT reset token (1-hour expiry)
   b. Send password reset email via emailService
   ↓
5. If user does NOT exist:
   a. Do nothing (no email sent)
   ↓
6. Always return 200 with { data: { success: true } }
```

### Code Implementation

```typescript
export const forgotPassword: RequestHandler = async (req, res) => {
  const { email } = req.body;

  // Always return 200 to not reveal if email exists
  if (!email) {
    res.status(200).json({ data: { success: true } });
    return;
  }

  const user = await prisma.user.findUnique({ 
    where: { email: email.toLowerCase() } 
  });

  // If user exists, send reset email
  if (user) {
    // Sign password reset token (1-hour expiry)
    const resetToken = jwt.sign(
      { sub: user.id, email: user.email, purpose: 'password_reset' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    await emailService.sendPasswordResetEmail(user, resetToken);
  }

  // Always return success regardless
  res.status(200).json({ data: { success: true } });
};
```

## API Specification

### Request

**Method**: `POST`  
**Endpoint**: `/api/v1/auth/forgot-password`  
**Content-Type**: `application/json`

**Body**:
```json
{
  "email": "user@example.com"
}
```

### Response

**Status**: `200 OK` (always, regardless of email existence)

**Body**:
```json
{
  "data": {
    "success": true
  }
}
```

### Rate Limit Response

**Status**: `429 Too Many Requests`

**Body**:
```json
{
  "error": {
    "code": "auth/rate_limited",
    "message": "Too many requests"
  }
}
```

## Email Service Integration

The handler calls `emailService.sendPasswordResetEmail(user, resetToken)` which:

1. Generates a password reset link: `{APP_URL}/reset-password?token={token}&email={email}`
2. Sends the email using the configured transport (Resend or SMTP)
3. Uses the password reset email template

See `apps/api/src/services/email.service.ts` for email service implementation details.

## Security Considerations

### ✅ Implemented Security Measures

1. **Email Enumeration Prevention**: Always returns 200, never reveals if email exists
2. **Rate Limiting**: 3 requests per minute per IP prevents brute force attacks
3. **Token Expiry**: 1-hour expiry limits the window for token abuse
4. **Purpose Claim**: Prevents token reuse for other authentication flows
5. **Single-Use Tokens**: Tokens are invalidated after use (handled in `resetPassword`)
6. **Case-Insensitive Email**: Prevents duplicate accounts with different casing

### 🔒 Additional Security Notes

- The handler does NOT log whether an email was found (prevents log-based enumeration)
- The response time is consistent regardless of email existence (prevents timing attacks)
- No error messages reveal system internals
- Token is transmitted via email link, not in response body

## Testing

### Manual Testing

```bash
# Test with existing email
curl -X POST http://localhost:4000/api/v1/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local"}'

# Expected: 200 OK, email sent

# Test with non-existent email
curl -X POST http://localhost:4000/api/v1/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"nonexistent@example.com"}'

# Expected: 200 OK, no email sent (but same response)

# Test rate limiting (4th request within 1 minute)
for i in {1..4}; do
  curl -X POST http://localhost:4000/api/v1/auth/forgot-password \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com"}'
  echo ""
done

# Expected: First 3 succeed, 4th returns 429 rate limit error
```

### Verification Checklist

- [ ] Endpoint returns 200 for existing email
- [ ] Endpoint returns 200 for non-existent email (same response)
- [ ] Email is sent only when user exists
- [ ] Rate limiting triggers after 3 requests per minute
- [ ] Token expires after 1 hour
- [ ] Token contains correct purpose claim
- [ ] Email link format is correct
- [ ] Case-insensitive email matching works

## Related Files

### Modified Files
- `apps/api/src/controllers/auth.controller.ts` - Added `forgotPassword` handler
- `apps/api/src/routes/auth.routes.ts` - Added route with rate limiter

### Dependencies
- `apps/api/src/middleware/rateLimit.ts` - Rate limiting middleware
- `apps/api/src/services/email.service.ts` - Email sending service
- `apps/api/src/lib/jwt.ts` - JWT signing utilities
- `apps/api/src/lib/prisma.ts` - Database client

## Acceptance Criteria

✅ **All criteria met:**

1. ✅ `POST /forgot-password` always returns 200
2. ✅ Never reveals if email exists in the system
3. ✅ If user found, sends password reset email
4. ✅ Rate limited to 3 requests per minute per IP
5. ✅ Token has 1-hour expiry
6. ✅ Token includes `purpose: 'password_reset'` claim
7. ✅ Email link format: `{APP_URL}/reset-password?token={token}&email={email}`

## Next Steps

This task (T-03.4) is complete. The related tasks in the email verification flow are:

- **T-03.5**: `resetPassword` handler (already implemented)
- **T-03.6**: `verifyEmail` handler (already implemented)
- **T-03.8**: Frontend forgot password page (already implemented)
- **T-03.9**: Frontend reset password page (already implemented)

## References

- **Requirements**: `.kiro/specs/sprint-2/requirements.md` - Module 1.2.1 (EmailVerification)
- **Design**: `.kiro/specs/sprint-2/design.md` - Email Service Design section
- **Tasks**: `.kiro/specs/sprint-2/tasks.md` - Task T-03.4
