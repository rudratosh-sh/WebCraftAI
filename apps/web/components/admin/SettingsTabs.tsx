'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useToast } from '@/hooks/use-toast';

interface SettingsTabsProps {
  initialSettings: Record<string, Record<string, any>>;
}

// Sprint badge helper
function SprintBadge({ label }: { label: string }) {
  return (
    <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-violet-100 text-violet-600">
      {label}
    </span>
  );
}

// Field wrapper for disabled future-sprint fields
function DisabledField({ children, sprint }: { children: React.ReactNode; sprint: string }) {
  return (
    <div className="opacity-50 cursor-not-allowed pointer-events-none relative">
      {children}
      <span className="absolute top-0 right-0 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-violet-100 text-violet-600">
        {sprint}
      </span>
    </div>
  );
}

// Reusable field label
function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-secondary)] font-bold block mb-1.5">
      {children}
    </label>
  );
}

// Reusable input
function SettingInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="w-full bg-[var(--bg-surface-raised)] border border-[var(--border-input)] rounded-xl px-4 py-3 text-[var(--text-primary)] font-medium text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
    />
  );
}

// Reusable textarea
function SettingTextarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      rows={3}
      className="w-full bg-[var(--bg-surface-raised)] border border-[var(--border-input)] rounded-xl px-4 py-3 text-[var(--text-primary)] font-medium text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all resize-none"
    />
  );
}

// Reusable select
function SettingSelect(props: React.SelectHTMLAttributes<HTMLSelectElement> & { children: React.ReactNode }) {
  const { children, ...rest } = props;
  return (
    <select
      {...rest}
      className="w-full bg-[var(--bg-surface-raised)] border border-[var(--border-input)] rounded-xl px-4 py-3 text-[var(--text-primary)] font-medium text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
    >
      {children}
    </select>
  );
}

// Toggle switch
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-12 h-6 rounded-full relative transition-colors ${checked ? 'bg-violet-600' : 'bg-[var(--border-strong)]'}`}
    >
      <span
        className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'right-1' : 'left-1'}`}
      />
    </button>
  );
}

// Card wrapper
function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-[var(--bg-surface)] rounded-2xl p-8 shadow-[var(--shadow-sm)] ${className}`}>
      {children}
    </div>
  );
}

// Card header
function CardHeader({ title, description, icon }: { title: string; description: string; icon: string }) {
  return (
    <div className="flex items-center justify-between mb-8">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">{title}</h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1">{description}</p>
      </div>
      <span className="material-symbols-outlined text-violet-300 text-3xl">{icon}</span>
    </div>
  );
}

const DEFAULTS: Record<string, Record<string, string>> = {
  general: { app_name: '', app_url: '', support_email: '', app_description: '', timezone: 'UTC', maintenance_mode: 'false', maintenance_message: '' },
  email: { from_name: '', from_email: '', smtp_host: '', smtp_port: '587', smtp_user: '', smtp_pass: '', resend_api_key: '' },
  ai: { default_ai_provider: 'openai', max_iterations: '10', enable_user_ai_keys: 'false' },
  billing: { currency: 'USD', tax_rate: '0', invoice_prefix: 'INV-', bank_details: '' },
  auth: { registration_enabled: 'true', email_verification_required: 'true', google_oauth_enabled: 'false' },
  domains: { primary_domain: '', enable_subdomains: 'false', enable_custom_domains: 'false' },
  gdpr: { cookie_consent_enabled: 'false', data_retention_days: '90', deletion_grace_days: '30' },
  referral: { referral_enabled: 'false', signup_bonus_amount: '0', commission_rate: '10' },
  integrations: { recaptcha_site_key: '', recaptcha_secret_key: '', ga_measurement_id: '' },
};

// Sprint 2 keys per group — only these get saved
const SPRINT2_KEYS: Record<string, string[]> = {
  general: ['app_name', 'app_url', 'support_email', 'app_description', 'timezone', 'maintenance_mode', 'maintenance_message'],
  email: ['from_name', 'from_email', 'smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'resend_api_key'],
  ai: ['default_ai_provider', 'max_iterations', 'enable_user_ai_keys'],
  billing: ['currency', 'tax_rate', 'invoice_prefix', 'bank_details'],
  auth: ['registration_enabled', 'email_verification_required', 'google_oauth_enabled'],
  domains: ['primary_domain', 'enable_subdomains', 'enable_custom_domains'],
  gdpr: ['cookie_consent_enabled', 'data_retention_days', 'deletion_grace_days'],
  referral: ['referral_enabled', 'signup_bonus_amount', 'commission_rate'],
  integrations: ['recaptcha_site_key', 'recaptcha_secret_key', 'ga_measurement_id'],
};

// ─── TAB PANELS ───────────────────────────────────────────────────────────────

function GeneralTab({ g, set }: { g: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Platform Identity" description="Control how your brand appears across the application." icon="palette" />
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <FieldLabel>App Name</FieldLabel>
              <SettingInput value={g.app_name || ''} onChange={e => set('app_name', e.target.value)} placeholder="My App" />
            </div>
            <div>
              <FieldLabel>Support Email</FieldLabel>
              <SettingInput type="email" value={g.support_email || ''} onChange={e => set('support_email', e.target.value)} placeholder="support@example.com" />
            </div>
          </div>
          <div>
            <FieldLabel>Base URL</FieldLabel>
            <div className="flex items-center bg-[var(--bg-surface-raised)] border border-[var(--border-input)] rounded-xl px-4 py-3">
              <span className="text-[var(--text-tertiary)] text-sm mr-2 shrink-0">https://</span>
              <input
                className="flex-grow bg-transparent border-none p-0 focus:outline-none text-[var(--text-primary)] font-medium text-sm"
                value={(g.app_url || '').replace(/^https?:\/\//, '')}
                onChange={e => set('app_url', 'https://' + e.target.value)}
                placeholder="app.example.com"
              />
            </div>
          </div>
          <div>
            <FieldLabel>App Description</FieldLabel>
            <SettingTextarea value={g.app_description || ''} onChange={e => set('app_description', e.target.value)} placeholder="Brief description of your platform..." />
          </div>
          <div>
            <FieldLabel>Timezone</FieldLabel>
            <SettingSelect value={g.timezone || 'UTC'} onChange={e => set('timezone', e.target.value)}>
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York</option>
              <option value="America/Los_Angeles">America/Los_Angeles</option>
              <option value="Europe/London">Europe/London</option>
              <option value="Europe/Paris">Europe/Paris</option>
              <option value="Asia/Tokyo">Asia/Tokyo</option>
              <option value="Asia/Kolkata">Asia/Kolkata</option>
              <option value="Australia/Sydney">Australia/Sydney</option>
            </SettingSelect>
          </div>
        </div>
      </Card>
      <Card>
        <CardHeader title="Maintenance" description="Control platform availability for users." icon="construction" />
        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">Maintenance Mode</p>
              <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Takes the platform offline for users</p>
            </div>
            <Toggle checked={g.maintenance_mode === 'true'} onChange={v => set('maintenance_mode', String(v))} />
          </div>
          {g.maintenance_mode === 'true' && (
            <div>
              <FieldLabel>Maintenance Message</FieldLabel>
              <SettingTextarea value={g.maintenance_message || ''} onChange={e => set('maintenance_message', e.target.value)} placeholder="We'll be back shortly..." />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

function EmailTab({ g, set }: { g: Record<string, string>; set: (k: string, v: string) => void }) {
  const [provider, setProvider] = useState<'resend' | 'smtp'>(g.resend_api_key ? 'resend' : 'smtp');
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Email Provider" description="Configure how outbound emails are sent." icon="mail" />
        <div className="space-y-6">
          <div className="flex gap-2 p-1 bg-[var(--bg-surface-raised)] rounded-xl w-fit">
            {(['resend', 'smtp'] as const).map(p => (
              <button
                key={p}
                onClick={() => setProvider(p)}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${provider === p ? 'bg-violet-600 text-white shadow' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              >
                {p === 'resend' ? 'Resend' : 'SMTP'}
              </button>
            ))}
          </div>
          {provider === 'resend' ? (
            <div>
              <FieldLabel>Resend API Key</FieldLabel>
              <SettingInput type="password" value={g.resend_api_key || ''} onChange={e => set('resend_api_key', e.target.value)} placeholder="re_••••••••" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <FieldLabel>SMTP Host</FieldLabel>
                  <SettingInput value={g.smtp_host || ''} onChange={e => set('smtp_host', e.target.value)} placeholder="smtp.example.com" />
                </div>
                <div>
                  <FieldLabel>SMTP Port</FieldLabel>
                  <SettingInput type="number" value={g.smtp_port || '587'} onChange={e => set('smtp_port', e.target.value)} placeholder="587" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <FieldLabel>SMTP Username</FieldLabel>
                  <SettingInput value={g.smtp_user || ''} onChange={e => set('smtp_user', e.target.value)} placeholder="user@example.com" />
                </div>
                <div>
                  <FieldLabel>SMTP Password</FieldLabel>
                  <SettingInput type="password" value={g.smtp_pass || ''} onChange={e => set('smtp_pass', e.target.value)} placeholder="••••••••" />
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title="Sender Identity" description="How recipients see your emails." icon="contact_mail" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <FieldLabel>From Name</FieldLabel>
            <SettingInput value={g.from_name || ''} onChange={e => set('from_name', e.target.value)} placeholder="My App" />
          </div>
          <div>
            <FieldLabel>From Email</FieldLabel>
            <SettingInput type="email" value={g.from_email || ''} onChange={e => set('from_email', e.target.value)} placeholder="noreply@example.com" />
          </div>
          <DisabledField sprint="Sprint 3">
            <div>
              <FieldLabel>Reply-To Address</FieldLabel>
              <SettingInput placeholder="reply@example.com" disabled />
            </div>
          </DisabledField>
        </div>
      </Card>
    </div>
  );
}

function AiTab({ g, set }: { g: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <Card>
            <CardHeader title="Provider Orchestration" description="Configure default AI provider and generation limits." icon="neurology" />
            <div className="space-y-6">
              <div>
                <FieldLabel>Default AI Provider</FieldLabel>
                <SettingSelect value={g.default_ai_provider || 'openai'} onChange={e => set('default_ai_provider', e.target.value)}>
                  <option value="openai">GPT-4o (OpenAI)</option>
                  <option value="anthropic">Claude 3.5 Sonnet (Anthropic)</option>
                  <option value="gemini">Gemini 1.5 Pro (Google)</option>
                </SettingSelect>
              </div>
              <DisabledField sprint="Sprint 3">
                <div>
                  <FieldLabel>Model Selection</FieldLabel>
                  <SettingSelect disabled>
                    <option>Auto (Recommended)</option>
                  </SettingSelect>
                </div>
              </DisabledField>
              <div>
                <FieldLabel>Max Build Iterations — {g.max_iterations || '10'} cycles</FieldLabel>
                <input
                  type="range" min="1" max="50"
                  value={g.max_iterations || '10'}
                  onChange={e => set('max_iterations', e.target.value)}
                  className="w-full h-1.5 bg-[var(--border-default)] rounded-lg appearance-none cursor-pointer accent-violet-600"
                />
                <div className="flex justify-between text-[10px] font-mono text-[var(--text-tertiary)] mt-1">
                  <span>1</span><span>25</span><span>50</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
        <div className="lg:col-span-4">
          <Card>
            <CardHeader title="Security & Usage" description="Control user access to AI features." icon="security" />
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">User API Keys</p>
                  <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Allow users to bring their own keys</p>
                </div>
                <Toggle checked={g.enable_user_ai_keys === 'true'} onChange={v => set('enable_user_ai_keys', String(v))} />
              </div>
              <DisabledField sprint="Sprint 3">
                <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">Prompt Detection</p>
                    <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Injection guard</p>
                  </div>
                  <Toggle checked={false} onChange={() => {}} />
                </div>
              </DisabledField>
              <DisabledField sprint="Sprint 3">
                <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">Context Caching</p>
                    <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Reduce token usage</p>
                  </div>
                  <Toggle checked={false} onChange={() => {}} />
                </div>
              </DisabledField>
            </div>
          </Card>
        </div>
      </div>
      {/* Infrastructure Health — static placeholder */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-tertiary)]">Infrastructure Health</p>
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-violet-100 text-violet-600">R&D</span>
        </div>
        <div className="flex items-center gap-4 opacity-40">
          <div className="w-16 h-16 rounded-full border-4 border-violet-200 flex items-center justify-center">
            <span className="text-sm font-bold text-violet-600">70%</span>
          </div>
          <div className="text-sm text-[var(--text-secondary)]">Live infrastructure metrics will appear here in a future sprint.</div>
        </div>
      </Card>
    </div>
  );
}

function BillingTab({ g, set }: { g: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="General Commerce" description="Currency and billing configuration." icon="payments" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <FieldLabel>Currency</FieldLabel>
            <SettingSelect value={g.currency || 'USD'} onChange={e => set('currency', e.target.value)}>
              <option value="USD">USD — US Dollar</option>
              <option value="EUR">EUR — Euro</option>
              <option value="GBP">GBP — British Pound</option>
              <option value="INR">INR — Indian Rupee</option>
              <option value="CAD">CAD — Canadian Dollar</option>
              <option value="AUD">AUD — Australian Dollar</option>
            </SettingSelect>
          </div>
          <DisabledField sprint="Sprint 3">
            <div>
              <FieldLabel>Free Trial Days</FieldLabel>
              <SettingInput type="number" placeholder="14" disabled />
            </div>
          </DisabledField>
        </div>
      </Card>
      <Card>
        <CardHeader title="Compliance" description="Tax and invoice settings." icon="receipt_long" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <FieldLabel>Global Tax Rate (%)</FieldLabel>
            <SettingInput type="number" step="0.01" value={g.tax_rate || '0'} onChange={e => set('tax_rate', e.target.value)} placeholder="0.00" />
          </div>
          <div>
            <FieldLabel>Invoice Prefix</FieldLabel>
            <SettingInput value={g.invoice_prefix || 'INV-'} onChange={e => set('invoice_prefix', e.target.value)} placeholder="INV-" />
          </div>
        </div>
        <div className="mt-6">
          <FieldLabel>Bank Details</FieldLabel>
          <SettingTextarea value={g.bank_details || ''} onChange={e => set('bank_details', e.target.value)} placeholder="Bank name, account number, routing number..." />
        </div>
      </Card>
      <Card>
        <CardHeader title="Billing Cycles" description="Subscription and renewal settings." icon="autorenew" />
        <div className="space-y-4">
          <DisabledField sprint="Sprint 3">
            <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Yearly Billing</p>
                <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Offer annual subscription discounts</p>
              </div>
              <Toggle checked={false} onChange={() => {}} />
            </div>
          </DisabledField>
          <DisabledField sprint="Sprint 3">
            <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Auto-Renew Subscriptions</p>
                <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Automatically renew on expiry</p>
              </div>
              <Toggle checked={false} onChange={() => {}} />
            </div>
          </DisabledField>
        </div>
      </Card>
    </div>
  );
}

function AuthTab({ g, set }: { g: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <Card>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">Google OAuth Provider</h2>
                <p className="text-sm text-[var(--text-secondary)] mt-1">Configure Google sign-in for your users.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 rounded-full text-xs font-bold ${g.google_oauth_enabled === 'true' ? 'bg-emerald-100 text-emerald-700' : 'bg-[var(--bg-surface-raised)] text-[var(--text-secondary)]'}`}>
                  {g.google_oauth_enabled === 'true' ? 'ENABLED' : 'DISABLED'}
                </span>
                <Toggle checked={g.google_oauth_enabled === 'true'} onChange={v => set('google_oauth_enabled', String(v))} />
              </div>
            </div>
            <div className="space-y-4">
              <DisabledField sprint="Sprint 4">
                <div>
                  <FieldLabel>Google Client ID</FieldLabel>
                  <SettingInput placeholder="123456789-abc.apps.googleusercontent.com" disabled />
                </div>
              </DisabledField>
              <DisabledField sprint="Sprint 4">
                <div>
                  <FieldLabel>Google Client Secret</FieldLabel>
                  <SettingInput type="password" placeholder="••••••••" disabled />
                </div>
              </DisabledField>
            </div>
            <p className="mt-6 text-xs text-amber-600 bg-amber-50 rounded-lg px-4 py-3 font-mono">
              ⚠ Changes to OAuth configuration will log out all current users.
            </p>
          </Card>
        </div>
        <div className="lg:col-span-4">
          <Card>
            <CardHeader title="Access Rules" description="Control registration and verification." icon="admin_panel_settings" />
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">New Registrations</p>
                  <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Allow new user sign-ups</p>
                </div>
                <Toggle checked={g.registration_enabled === 'true'} onChange={v => set('registration_enabled', String(v))} />
              </div>
              <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">Email Verification</p>
                  <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Require verified email to login</p>
                </div>
                <Toggle checked={g.email_verification_required === 'true'} onChange={v => set('email_verification_required', String(v))} />
              </div>
              <DisabledField sprint="Sprint 5">
                <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">Magic Link Auth</p>
                    <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Passwordless login</p>
                  </div>
                  <Toggle checked={false} onChange={() => {}} />
                </div>
              </DisabledField>
            </div>
          </Card>
        </div>
      </div>
      <Card>
        <CardHeader title="Session & MFA" description="Advanced security controls." icon="lock" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <DisabledField sprint="Sprint 5">
            <div>
              <FieldLabel>Session Duration</FieldLabel>
              <SettingSelect disabled>
                <option>24 hours</option>
                <option>7 days</option>
                <option>30 days</option>
              </SettingSelect>
            </div>
          </DisabledField>
          <DisabledField sprint="Sprint 5">
            <div>
              <FieldLabel>Multi-Factor Authentication</FieldLabel>
              <SettingSelect disabled>
                <option>Optional</option>
                <option>Required</option>
              </SettingSelect>
            </div>
          </DisabledField>
        </div>
      </Card>
    </div>
  );
}

function DomainsTab({ g, set }: { g: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader title="Primary Domain Configuration" description="Your platform's root domain settings." icon="language" />
            <div className="space-y-4">
              <div>
                <FieldLabel>Root Domain</FieldLabel>
                <SettingInput value={g.primary_domain || ''} onChange={e => set('primary_domain', e.target.value)} placeholder="app.example.com" />
              </div>
              <DisabledField sprint="Sprint 5">
                <div>
                  <FieldLabel>Static Server IP</FieldLabel>
                  <SettingInput placeholder="192.168.1.1" disabled />
                </div>
              </DisabledField>
              <DisabledField sprint="Sprint 5">
                <div>
                  <FieldLabel>Protocol</FieldLabel>
                  <SettingSelect disabled>
                    <option>HTTPS</option>
                    <option>HTTP</option>
                  </SettingSelect>
                </div>
              </DisabledField>
            </div>
          </Card>
          <Card>
            <CardHeader title="Routing Rules" description="Subdomain and redirect configuration." icon="route" />
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">Wildcard Subdomains</p>
                  <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Enable *.yourdomain.com routing</p>
                </div>
                <Toggle checked={g.enable_subdomains === 'true'} onChange={v => set('enable_subdomains', String(v))} />
              </div>
              <DisabledField sprint="Sprint 5">
                <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">Strict WWW Redirect</p>
                    <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Force www prefix on all requests</p>
                  </div>
                  <Toggle checked={false} onChange={() => {}} />
                </div>
              </DisabledField>
            </div>
          </Card>
        </div>
        <div className="lg:col-span-5 space-y-6">
          {/* SSL — static placeholder */}
          <div className="bg-[var(--color-gray-900)] rounded-2xl p-6 text-white relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <p className="font-mono text-[10px] uppercase tracking-widest opacity-60">SSL Security</p>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-violet-800 text-violet-200">Sprint 5</span>
            </div>
            <div className="opacity-40 space-y-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-400 text-sm">verified</span>
                <span className="text-sm">Certificate Active</span>
              </div>
              <p className="text-xs opacity-60">Auto-provisioning and certificate management will be available in Sprint 5.</p>
            </div>
          </div>
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[var(--text-primary)]">Custom Domains</h2>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-violet-100 text-violet-600">Sprint 5</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl opacity-50 cursor-not-allowed">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Enable Custom Domains</p>
                <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Allow users to map their own domains</p>
              </div>
              <Toggle checked={g.enable_custom_domains === 'true'} onChange={v => set('enable_custom_domains', String(v))} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function GdprTab({ g, set }: { g: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader title="Cookie Consent Management" description="Control the consent banner shown to users." icon="cookie" />
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">Enable Consent Banner</p>
                  <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Show GDPR cookie consent to visitors</p>
                </div>
                <Toggle checked={g.cookie_consent_enabled === 'true'} onChange={v => set('cookie_consent_enabled', String(v))} />
              </div>
              <DisabledField sprint="Sprint 6">
                <div>
                  <FieldLabel>Banner Message Content</FieldLabel>
                  <SettingTextarea placeholder="We use cookies to improve your experience..." disabled />
                </div>
              </DisabledField>
              <DisabledField sprint="Sprint 6">
                <div>
                  <FieldLabel>Privacy Policy URL</FieldLabel>
                  <SettingInput placeholder="https://example.com/privacy" disabled />
                </div>
              </DisabledField>
            </div>
          </Card>
          <Card>
            <CardHeader title="Data Retention & Pruning" description="Configure how long data is kept." icon="schedule" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <FieldLabel>Log Retention (days)</FieldLabel>
                <SettingSelect value={g.data_retention_days || '90'} onChange={e => set('data_retention_days', e.target.value)}>
                  <option value="30">30 days</option>
                  <option value="60">60 days</option>
                  <option value="90">90 days</option>
                  <option value="180">180 days</option>
                  <option value="365">1 year</option>
                </SettingSelect>
              </div>
              <div>
                <FieldLabel>Inactivity Deletion Grace (days)</FieldLabel>
                <SettingSelect value={g.deletion_grace_days || '30'} onChange={e => set('deletion_grace_days', e.target.value)}>
                  <option value="7">7 days</option>
                  <option value="14">14 days</option>
                  <option value="30">30 days</option>
                  <option value="60">60 days</option>
                  <option value="90">90 days</option>
                </SettingSelect>
              </div>
            </div>
          </Card>
        </div>
        <div className="lg:col-span-5 space-y-6">
          {/* Banner preview — static */}
          <div className="bg-[var(--color-gray-900)] rounded-2xl p-6 text-white">
            <p className="font-mono text-[10px] uppercase tracking-widest opacity-60 mb-4">Live Banner Preview</p>
            <div className="bg-[var(--color-gray-800)] rounded-xl p-4 opacity-50">
              <p className="text-xs mb-3">We use cookies to improve your experience on our platform.</p>
              <div className="flex gap-2">
                <span className="px-3 py-1 bg-violet-600 rounded-full text-xs font-bold">Accept</span>
                <span className="px-3 py-1 bg-[var(--color-gray-700)] rounded-full text-xs">Decline</span>
              </div>
            </div>
          </div>
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[var(--text-primary)]">Granular Consents</h2>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-violet-100 text-violet-600">Sprint 6</span>
            </div>
            <div className="space-y-3 opacity-50 cursor-not-allowed pointer-events-none">
              <div className="flex items-center justify-between p-3 bg-[var(--bg-surface-raised)] rounded-xl">
                <p className="text-sm font-medium text-[var(--text-primary)]">Necessary Cookies</p>
                <span className="text-xs text-emerald-600 font-bold">Always On</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-[var(--bg-surface-raised)] rounded-xl">
                <p className="text-sm font-medium text-[var(--text-primary)]">Analytical Data</p>
                <Toggle checked={false} onChange={() => {}} />
              </div>
              <div className="flex items-center justify-between p-3 bg-[var(--bg-surface-raised)] rounded-xl">
                <p className="text-sm font-medium text-[var(--text-primary)]">Marketing & Tracking</p>
                <Toggle checked={false} onChange={() => {}} />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ReferralTab({ g, set }: { g: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <div className="space-y-6">
      {/* Program status banner */}
      <div className={`rounded-2xl p-6 flex items-center justify-between ${g.referral_enabled === 'true' ? 'bg-emerald-50 border border-emerald-200' : 'bg-[var(--bg-surface-raised)] border border-[var(--border-default)]'}`}>
        <div>
          <p className="font-bold text-[var(--text-primary)]">Referral Program Status</p>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">{g.referral_enabled === 'true' ? 'Program is active and accepting referrals.' : 'Program is currently disabled.'}</p>
        </div>
        <Toggle checked={g.referral_enabled === 'true'} onChange={v => set('referral_enabled', String(v))} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <Card>
            <CardHeader title="Reward Structure" description="Configure commission and bonus amounts." icon="redeem" />
            <div className="space-y-6">
              <div>
                <FieldLabel>Commission Rate (%)</FieldLabel>
                <SettingInput type="number" step="0.1" value={g.commission_rate || '10'} onChange={e => set('commission_rate', e.target.value)} placeholder="10" />
              </div>
              <div>
                <FieldLabel>Signup Bonus Amount</FieldLabel>
                <SettingInput type="number" step="0.01" value={g.signup_bonus_amount || '0'} onChange={e => set('signup_bonus_amount', e.target.value)} placeholder="0.00" />
              </div>
              <DisabledField sprint="Sprint 6">
                <div>
                  <FieldLabel>Bonus Multiplier</FieldLabel>
                  <SettingInput type="number" placeholder="1.5" disabled />
                </div>
              </DisabledField>
            </div>
          </Card>
        </div>
        <div className="lg:col-span-5">
          <Card>
            <CardHeader title="Tracking & Logistics" description="Advanced referral controls." icon="track_changes" />
            <div className="space-y-3">
              <DisabledField sprint="Sprint 6">
                <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">Auto-Approval</p>
                    <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Auto-approve referral payouts</p>
                  </div>
                  <Toggle checked={false} onChange={() => {}} />
                </div>
              </DisabledField>
              <DisabledField sprint="Sprint 6">
                <div className="flex items-center justify-between p-4 bg-[var(--bg-surface-raised)] rounded-xl">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">Email Notifications</p>
                    <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">Notify on new referrals</p>
                  </div>
                  <Toggle checked={false} onChange={() => {}} />
                </div>
              </DisabledField>
              <DisabledField sprint="Sprint 6">
                <div>
                  <FieldLabel>Minimum Payout Threshold</FieldLabel>
                  <SettingInput type="number" placeholder="50.00" disabled />
                </div>
              </DisabledField>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function IntegrationsTab({ g, set }: { g: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <Card>
            <CardHeader title="Analytics & Monitoring" description="Connect third-party analytics and monitoring tools." icon="analytics" />
            <div className="space-y-6">
              <div>
                <FieldLabel>Google Analytics Measurement ID</FieldLabel>
                <SettingInput value={g.ga_measurement_id || ''} onChange={e => set('ga_measurement_id', e.target.value)} placeholder="G-XXXXXXXXXX" />
              </div>
              <DisabledField sprint="Sprint 6">
                <div>
                  <FieldLabel>Sentry DSN Endpoint</FieldLabel>
                  <SettingInput placeholder="https://xxx@sentry.io/xxx" disabled />
                </div>
              </DisabledField>
              <DisabledField sprint="Sprint 6">
                <div>
                  <FieldLabel>Crisp Website ID</FieldLabel>
                  <SettingInput placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" disabled />
                </div>
              </DisabledField>
            </div>
          </Card>
          <Card className="mt-6">
            <CardHeader title="Security" description="reCAPTCHA configuration for form protection." icon="verified_user" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <FieldLabel>reCAPTCHA Site Key</FieldLabel>
                <SettingInput value={g.recaptcha_site_key || ''} onChange={e => set('recaptcha_site_key', e.target.value)} placeholder="6Le..." />
              </div>
              <div>
                <FieldLabel>reCAPTCHA Secret Key</FieldLabel>
                <SettingInput type="password" value={g.recaptcha_secret_key || ''} onChange={e => set('recaptcha_secret_key', e.target.value)} placeholder="••••••••" />
              </div>
            </div>
          </Card>
        </div>
        <div className="lg:col-span-4 space-y-6">
          {/* Service Health — static placeholder */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-tertiary)]">Service Health</p>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-violet-100 text-violet-600">R&D</span>
            </div>
            <div className="space-y-3 opacity-40">
              {['Google Analytics', 'Sentry', 'Crisp Chat'].map(s => (
                <div key={s} className="flex items-center justify-between p-3 bg-[var(--bg-surface-raised)] rounded-xl">
                  <span className="text-sm text-[var(--text-primary)]">{s}</span>
                  <span className="w-2 h-2 rounded-full bg-[var(--border-strong)]" />
                </div>
              ))}
            </div>
          </Card>
          {/* API Latency — static placeholder */}
          <Card>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-tertiary)] mb-4">API Latency</p>
            <div className="opacity-40 space-y-2">
              {[80, 60, 90, 45, 70].map((w, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="h-2 bg-violet-400 rounded-full" style={{ width: `${w}%` }} />
                  <span className="text-xs font-mono text-[var(--text-tertiary)]">{w}ms</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─── MODALS ───────────────────────────────────────────────────────────────────

function ClearCacheModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-[var(--bg-surface)] rounded-2xl p-8 shadow-[var(--shadow-lg)] w-full max-w-md mx-4">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center">
            <span className="material-symbols-outlined text-rose-600">delete_sweep</span>
          </div>
          <div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">Clear system cache?</h3>
            <p className="text-sm text-[var(--text-secondary)]">This action cannot be undone.</p>
          </div>
        </div>
        <p className="text-sm text-[var(--text-secondary)] mb-8">
          This action will invalidate all stored API responses and temporary files. Users may experience slower load times until the cache is rebuilt.
        </p>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="px-6 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
            Cancel
          </button>
          <div className="relative">
            <button disabled className="px-6 py-2.5 bg-rose-600 text-white text-sm font-bold rounded-xl opacity-50 cursor-not-allowed flex items-center gap-2">
              Clear Cache
              <SprintBadge label="R&D" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function BackupDatabaseModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-[var(--bg-surface)] rounded-2xl p-8 shadow-[var(--shadow-lg)] w-full max-w-md mx-4">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-violet-100 flex items-center justify-center">
            <span className="material-symbols-outlined text-violet-600">backup</span>
          </div>
          <div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">Backup Database</h3>
            <p className="text-sm text-[var(--text-secondary)]">Create a full database snapshot.</p>
          </div>
        </div>
        <div className="space-y-3 mb-6">
          <label className="flex items-center gap-3 p-4 bg-[var(--bg-surface-raised)] rounded-xl cursor-not-allowed opacity-50">
            <input type="checkbox" disabled className="rounded" />
            <span className="text-sm font-medium text-[var(--text-primary)]">Include System Logs</span>
          </label>
          <label className="flex items-center gap-3 p-4 bg-[var(--bg-surface-raised)] rounded-xl cursor-not-allowed opacity-50">
            <input type="checkbox" disabled className="rounded" />
            <span className="text-sm font-medium text-[var(--text-primary)]">Compress Database Archive</span>
          </label>
        </div>
        <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-4 py-3 font-mono mb-6">
          ⏱ Estimated completion time: 4–6 minutes
        </p>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="px-6 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
            Cancel
          </button>
          <button disabled className="px-6 py-2.5 bg-violet-600 text-white text-sm font-bold rounded-xl opacity-50 cursor-not-allowed flex items-center gap-2">
            Start Backup Now
            <SprintBadge label="R&D" />
          </button>
        </div>
      </div>
    </div>
  );
}

function MaintenanceModeModal({ onClose, onConfirm, loading }: { onClose: () => void; onConfirm: () => void; loading: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-[var(--bg-surface)] rounded-2xl p-8 shadow-[var(--shadow-lg)] w-full max-w-md mx-4">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center">
            <span className="material-symbols-outlined text-rose-600">power_settings_new</span>
          </div>
          <div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">Enable Maintenance Mode?</h3>
            <p className="text-sm text-[var(--text-secondary)]">This will take the platform offline.</p>
          </div>
        </div>
        <p className="text-sm text-[var(--text-secondary)] mb-8">
          Activating this will take the platform offline. All active users will be logged out and see a maintenance page. API requests will return a 503 error.
        </p>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose} disabled={loading} className="px-6 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-50">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="px-6 py-2.5 bg-rose-600 text-white text-sm font-bold rounded-xl hover:bg-rose-700 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? (
              <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Enabling...</>
            ) : 'Enable Maintenance'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

const TABS = [
  { key: 'general', label: 'General' },
  { key: 'email', label: 'Email' },
  { key: 'ai', label: 'AI', pulse: true },
  { key: 'billing', label: 'Billing' },
  { key: 'auth', label: 'Auth' },
  { key: 'domains', label: 'Domains' },
  { key: 'gdpr', label: 'GDPR' },
  { key: 'referral', label: 'Referral' },
  { key: 'integrations', label: 'Integrations' },
];

export function SettingsTabs({ initialSettings }: SettingsTabsProps) {
  const { data: session } = useSession();
  const { toast } = useToast();

  // Merge DB values with defaults so fresh installs show sensible values
  const [settings, setSettings] = useState<Record<string, Record<string, string>>>(() => {
    const merged: Record<string, Record<string, string>> = {};
    for (const group of Object.keys(DEFAULTS)) {
      merged[group] = { ...DEFAULTS[group], ...(initialSettings[group] || {}) };
    }
    return merged;
  });

  const [dirtyGroups, setDirtyGroups] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState('general');
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState<'cache' | 'backup' | 'maintenance' | null>(null);
  const [maintenanceLoading, setMaintenanceLoading] = useState(false);

  const set = (group: string) => (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [group]: { ...prev[group], [key]: value } }));
    setDirtyGroups(prev => new Set(prev).add(group));
  };

  const saveAll = async () => {
    setSaving(true);
    const token = (session as any)?.user?.accessToken;
    try {
      for (const group of Array.from(dirtyGroups)) {
        // Only save Sprint 2 keys
        const allowedKeys = SPRINT2_KEYS[group] || [];
        const payload: Record<string, string> = {};
        for (const k of allowedKeys) {
          if (settings[group]?.[k] !== undefined) payload[k] = settings[group][k];
        }
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/settings/${group}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`Failed to save ${group}`);
      }
      toast({ title: 'Settings saved', description: 'All changes have been saved successfully.' });
      setDirtyGroups(new Set());
    } catch {
      toast({ title: 'Save failed', description: 'Could not save settings. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    const merged: Record<string, Record<string, string>> = {};
    for (const group of Object.keys(DEFAULTS)) {
      merged[group] = { ...DEFAULTS[group], ...(initialSettings[group] || {}) };
    }
    setSettings(merged);
    setDirtyGroups(new Set());
  };

  const handleMaintenanceConfirm = async () => {
    setMaintenanceLoading(true);
    const token = (session as any)?.user?.accessToken;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/settings/general`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ maintenance_mode: 'true' }),
      });
      if (!res.ok) throw new Error();
      setSettings(prev => ({ ...prev, general: { ...prev.general, maintenance_mode: 'true' } }));
      toast({ title: 'Maintenance mode enabled', description: 'The platform is now in maintenance mode.' });
      setModal(null);
    } catch {
      toast({ title: 'Failed', description: 'Could not enable maintenance mode.' });
    } finally {
      setMaintenanceLoading(false);
    }
  };

  const g = (group: string) => settings[group] || DEFAULTS[group] || {};

  return (
    <>
      {/* Pill Tab Bar */}
      <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === tab.key
                ? 'bg-violet-600 text-white shadow-md shadow-violet-600/20'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-raised)]'
            }`}
          >
            {tab.label}
            {tab.pulse && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
            {dirtyGroups.has(tab.key) && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
          </button>
        ))}
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main content — col-span-8 */}
        <div className="lg:col-span-8">
          {activeTab === 'general' && <GeneralTab g={g('general')} set={set('general')} />}
          {activeTab === 'email' && <EmailTab g={g('email')} set={set('email')} />}
          {activeTab === 'ai' && <AiTab g={g('ai')} set={set('ai')} />}
          {activeTab === 'billing' && <BillingTab g={g('billing')} set={set('billing')} />}
          {activeTab === 'auth' && <AuthTab g={g('auth')} set={set('auth')} />}
          {activeTab === 'domains' && <DomainsTab g={g('domains')} set={set('domains')} />}
          {activeTab === 'gdpr' && <GdprTab g={g('gdpr')} set={set('gdpr')} />}
          {activeTab === 'referral' && <ReferralTab g={g('referral')} set={set('referral')} />}
          {activeTab === 'integrations' && <IntegrationsTab g={g('integrations')} set={set('integrations')} />}
        </div>

        {/* Sidebar — col-span-4 */}
        <div className="lg:col-span-4 space-y-6">
          {/* System Health */}
          <div className="bg-violet-600 p-8 rounded-3xl text-white overflow-hidden relative group">
            <div className="relative z-10">
              <p className="font-mono text-[10px] tracking-[0.2em] opacity-80 mb-6 uppercase">System Health</p>
              <div className="flex items-end gap-2 mb-2">
                <span className="text-5xl font-black tracking-tighter">99.9</span>
                <span className="text-xl font-bold mb-1.5 opacity-60">%</span>
              </div>
              <p className="text-sm opacity-90 leading-relaxed max-w-[200px]">Uptime across all nodes in the last 30 days.</p>
            </div>
            <div className="absolute -right-10 -bottom-10 opacity-10 group-hover:scale-110 transition-transform duration-500">
              <span className="material-symbols-outlined text-[160px]">bolt</span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-[var(--bg-surface-raised)] rounded-3xl p-6">
            <h3 className="font-bold text-sm mb-4 text-[var(--text-primary)]">Quick Actions</h3>
            <div className="space-y-2">
              <button
                onClick={() => setModal('cache')}
                className="w-full flex items-center justify-between p-4 bg-[var(--bg-surface)] rounded-xl hover:shadow-md transition-all active:scale-[0.98]"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[var(--text-primary)]">Clear Cache</span>
                  <SprintBadge label="R&D" />
                </div>
                <span className="material-symbols-outlined text-[var(--text-tertiary)]">delete_sweep</span>
              </button>
              <button
                onClick={() => setModal('backup')}
                className="w-full flex items-center justify-between p-4 bg-[var(--bg-surface)] rounded-xl hover:shadow-md transition-all active:scale-[0.98]"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[var(--text-primary)]">Backup Database</span>
                  <SprintBadge label="R&D" />
                </div>
                <span className="material-symbols-outlined text-[var(--text-tertiary)]">backup</span>
              </button>
              <button
                onClick={() => setModal('maintenance')}
                className="w-full flex items-center justify-between p-4 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-all active:scale-[0.98]"
              >
                <span className="text-sm font-bold">Maintenance Mode</span>
                <span className="material-symbols-outlined">power_settings_new</span>
              </button>
            </div>
          </div>

          {/* API Load Distribution */}
          <div className="bg-[var(--bg-surface)] rounded-3xl p-6 shadow-[var(--shadow-sm)] border border-violet-500/5">
            <p className="font-mono text-[10px] text-[var(--text-tertiary)] uppercase tracking-widest mb-4">API Load Distribution</p>
            <div className="h-2 w-full bg-[var(--bg-surface-raised)] rounded-full overflow-hidden mb-6">
              <div className="h-full bg-gradient-to-r from-violet-600 via-violet-400 to-violet-200 w-3/4 rounded-full" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] text-[var(--text-tertiary)] font-mono">TOKENS/SEC</p>
                <p className="text-lg font-bold text-[var(--text-primary)]">14.2k</p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-tertiary)] font-mono">LATENCY</p>
                <p className="text-lg font-bold text-[var(--text-primary)]">124ms</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Save Bar */}
      {dirtyGroups.size > 0 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 bg-white/80 backdrop-blur-xl px-6 py-4 rounded-full shadow-2xl flex items-center gap-8 border border-white/20">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span className="text-sm font-medium text-[var(--text-secondary)]">You have unsaved changes</span>
          </div>
          <div className="h-6 w-px bg-[var(--border-default)]" />
          <div className="flex items-center gap-3">
            <button onClick={discard} className="px-6 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
              Discard
            </button>
            <button
              onClick={saveAll}
              disabled={saving}
              className="px-8 py-2.5 bg-violet-600 text-white text-sm font-bold rounded-full shadow-lg shadow-violet-600/20 hover:bg-violet-700 active:scale-95 transition-all disabled:opacity-70 flex items-center gap-2"
            >
              {saving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              Save Configuration
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {modal === 'cache' && <ClearCacheModal onClose={() => setModal(null)} />}
      {modal === 'backup' && <BackupDatabaseModal onClose={() => setModal(null)} />}
      {modal === 'maintenance' && (
        <MaintenanceModeModal
          onClose={() => setModal(null)}
          onConfirm={handleMaintenanceConfirm}
          loading={maintenanceLoading}
        />
      )}
    </>
  );
}
