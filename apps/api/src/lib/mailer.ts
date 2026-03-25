import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import logger from './logger';

export interface MailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

// Transport type: 'resend' or 'smtp'
let transportType: 'resend' | 'smtp';
let resendClient: Resend | null = null;
let smtpTransport: Transporter | null = null;

// Initialize transport on module load
function initializeTransport() {
  const resendApiKey = process.env.RESEND_API_KEY;

  if (resendApiKey) {
    // Use Resend if API key is set
    resendClient = new Resend(resendApiKey);
    transportType = 'resend';
    logger.info('Email transport: Resend');
  } else {
    // Fallback to SMTP
    const smtpHost = process.env.SMTP_HOST || 'smtp.mailgun.org';
    const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
    const smtpSecure = process.env.SMTP_SECURE === 'true';
    const smtpUser = process.env.SMTP_USER || '';
    const smtpPass = process.env.SMTP_PASS || '';

    smtpTransport = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: smtpUser && smtpPass ? {
        user: smtpUser,
        pass: smtpPass,
      } : undefined,
    });

    transportType = 'smtp';
    logger.info(`Email transport: SMTP (${smtpHost}:${smtpPort})`);
  }
}

// Initialize on module load
initializeTransport();

/**
 * Send an email using the configured transport (Resend or SMTP)
 */
export async function sendMail(options: MailOptions): Promise<void> {
  const fromEmail = process.env.FROM_EMAIL || 'noreply@webswiftai.local';
  const fromName = process.env.FROM_NAME || 'WebSwiftAI';
  const from = `${fromName} <${fromEmail}>`;

  if (transportType === 'resend' && resendClient) {
    // Send via Resend
    await resendClient.emails.send({
      from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
  } else if (transportType === 'smtp' && smtpTransport) {
    // Send via SMTP
    await smtpTransport.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
  } else {
    throw new Error('Email transport not initialized');
  }
}
