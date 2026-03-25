import { render } from '@react-email/components';
import { sendMail } from '../lib/mailer';
import { WelcomeEmail } from '@repo/email-templates';
import type { User } from '@prisma/client';

const APP_URL = process.env.APP_URL || 'http://localhost:3000';

/**
 * Send email verification link to user
 * Link format: {APP_URL}/verify-email?token={token}&email={email}
 */
export async function sendVerificationEmail(
  user: Pick<User, 'email' | 'name'>,
  token: string
): Promise<void> {
  const verificationLink = `${APP_URL}/verify-email?token=${token}&email=${encodeURIComponent(user.email)}`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, sans-serif; background-color: #f6f9fc; margin: 0; padding: 0;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 48px;">
          <h1 style="font-size: 32px; font-weight: 700; color: #484848; margin-bottom: 24px;">Verify your email</h1>
          <p style="font-size: 16px; line-height: 26px; color: #484848; margin-bottom: 16px;">Hi ${user.name},</p>
          <p style="font-size: 16px; line-height: 26px; color: #484848; margin-bottom: 16px;">
            Thank you for registering! Please verify your email address by clicking the button below.
          </p>
          <div style="padding: 27px 0;">
            <a href="${verificationLink}" style="background-color: #5469d4; border-radius: 4px; color: #fff; font-size: 16px; font-weight: 600; text-decoration: none; text-align: center; display: inline-block; padding: 12px 20px;">
              Verify Email
            </a>
          </div>
          <p style="font-size: 14px; line-height: 24px; color: #666666; margin-top: 32px;">
            This link will expire in 24 hours. If you didn't create an account, you can safely ignore this email.
          </p>
        </div>
      </body>
    </html>
  `;

  const text = `Hi ${user.name},\n\nThank you for registering! Please verify your email address by clicking the link below:\n\n${verificationLink}\n\nThis link will expire in 24 hours. If you didn't create an account, you can safely ignore this email.`;

  await sendMail({
    to: user.email,
    subject: 'Verify your email address',
    html,
    text,
  });
}

/**
 * Send password reset link to user
 * Link format: {APP_URL}/reset-password?token={token}&email={email}
 */
export async function sendPasswordResetEmail(
  user: Pick<User, 'email' | 'name'>,
  token: string
): Promise<void> {
  const resetLink = `${APP_URL}/reset-password?token=${token}&email=${encodeURIComponent(user.email)}`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, sans-serif; background-color: #f6f9fc; margin: 0; padding: 0;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 48px;">
          <h1 style="font-size: 32px; font-weight: 700; color: #484848; margin-bottom: 24px;">Reset your password</h1>
          <p style="font-size: 16px; line-height: 26px; color: #484848; margin-bottom: 16px;">Hi ${user.name},</p>
          <p style="font-size: 16px; line-height: 26px; color: #484848; margin-bottom: 16px;">
            We received a request to reset your password. Click the button below to create a new password.
          </p>
          <div style="padding: 27px 0;">
            <a href="${resetLink}" style="background-color: #5469d4; border-radius: 4px; color: #fff; font-size: 16px; font-weight: 600; text-decoration: none; text-align: center; display: inline-block; padding: 12px 20px;">
              Reset Password
            </a>
          </div>
          <p style="font-size: 14px; line-height: 24px; color: #666666; margin-top: 32px;">
            This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.
          </p>
        </div>
      </body>
    </html>
  `;

  const text = `Hi ${user.name},\n\nWe received a request to reset your password. Click the link below to create a new password:\n\n${resetLink}\n\nThis link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.`;

  await sendMail({
    to: user.email,
    subject: 'Reset your password',
    html,
    text,
  });
}

/**
 * Send welcome email after successful email verification
 * Renders WelcomeEmail React template
 */
export async function sendWelcomeEmail(
  user: Pick<User, 'email' | 'name'>
): Promise<void> {
  const html = await render(
    WelcomeEmail({
      name: user.name,
      appUrl: APP_URL,
    })
  );

  const text = `Hi ${user.name},\n\nThank you for verifying your email. Your account is now active and ready to use.\n\nGet started by exploring your dashboard and building your first AI-powered application.\n\nVisit: ${APP_URL}/dashboard\n\nIf you have any questions, feel free to reach out to our support team.`;

  await sendMail({
    to: user.email,
    subject: 'Welcome to WebSwiftAI!',
    html,
    text,
  });
}

/**
 * Send notification to admin when a new user registers
 * Sends to ADMIN_EMAIL environment variable
 */
export async function sendAdminUserRegistered(
  user: Pick<User, 'email' | 'name' | 'createdAt'>
): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!adminEmail) {
    // Silently skip if ADMIN_EMAIL is not configured
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, sans-serif; background-color: #f6f9fc; margin: 0; padding: 0;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 48px;">
          <h1 style="font-size: 32px; font-weight: 700; color: #484848; margin-bottom: 24px;">New User Registration</h1>
          <p style="font-size: 16px; line-height: 26px; color: #484848; margin-bottom: 16px;">
            A new user has registered on the platform.
          </p>
          <div style="background-color: #f6f9fc; padding: 16px; border-radius: 4px; margin: 24px 0;">
            <p style="font-size: 14px; line-height: 20px; color: #484848; margin: 8px 0;"><strong>Name:</strong> ${user.name}</p>
            <p style="font-size: 14px; line-height: 20px; color: #484848; margin: 8px 0;"><strong>Email:</strong> ${user.email}</p>
            <p style="font-size: 14px; line-height: 20px; color: #484848; margin: 8px 0;"><strong>Registered:</strong> ${new Date(user.createdAt).toLocaleString()}</p>
          </div>
          <p style="font-size: 14px; line-height: 24px; color: #666666; margin-top: 32px;">
            This is an automated notification from WebSwiftAI.
          </p>
        </div>
      </body>
    </html>
  `;

  const text = `New User Registration\n\nA new user has registered on the platform.\n\nName: ${user.name}\nEmail: ${user.email}\nRegistered: ${new Date(user.createdAt).toLocaleString()}\n\nThis is an automated notification from WebSwiftAI.`;

  await sendMail({
    to: adminEmail,
    subject: 'New User Registration',
    html,
    text,
  });
}
