import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

// ── Inline encrypt (mirrors apps/api/src/lib/encryption.ts) ──
function encryptConfig(plaintext: string): string {
  const key = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv.toString('base64'), authTag.toString('base64'), encrypted.toString('base64')].join(':');
}

const prisma = new PrismaClient();

async function main() {
  // ── Admin User ──────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('admin123!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@webswiftai.local' },
    update: {},
    create: {
      name: 'Admin',
      email: 'admin@webswiftai.local',
      password: adminPassword,
      role: 'admin',
      status: 'active',
      emailVerifiedAt: new Date(),
    },
  });

  // ── AI Provider: OpenAI ─────────────────────────────────────
  const openai = await prisma.aiProvider.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'OpenAI',
      type: 'openai',
      config: {
        base_url: 'https://api.openai.com/v1',
        default_model: 'gpt-5.2',
        max_tokens: 8192,
        summarizer_max_tokens: 1500,
      },
      availableModels: ['gpt-5.2', 'gpt-5.1', 'gpt-5-mini', 'gpt-4.1', 'gpt-4.1-mini'],
      status: 'active',
      isDefault: true,
    },
  });

  // ── AI Provider: Anthropic ──────────────────────────────────
  const anthropic = await prisma.aiProvider.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'Anthropic',
      type: 'anthropic',
      config: {
        base_url: 'https://api.anthropic.com',
        default_model: 'claude-sonnet-4-5',
        max_tokens: 8192,
        summarizer_max_tokens: 1500,
      },
      availableModels: ['claude-opus-4-5', 'claude-sonnet-4-5', 'claude-haiku-4-5'],
      status: 'active',
      isDefault: false,
    },
  });

  // ── Builder Config ──────────────────────────────────────────
  const builder = await prisma.builder.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Default Builder',
      url: process.env.AI_SERVICE_URL ?? 'http://localhost:4001',
      port: 4001,
      serverKey: process.env.AI_SERVICE_SERVER_KEY ?? 'dev-server-key',
      status: 'active',
      maxIterations: 20,
    },
  });

  // ── Plans ───────────────────────────────────────────────────
  const freePlan = await prisma.plan.upsert({
    where: { slug: 'free' },
    update: {},
    create: {
      name: 'Free',
      slug: 'free',
      description: 'Get started with AI website building',
      price: 0,
      billingPeriod: 'monthly',
      features: ['3 projects', '50,000 build credits/month', 'Subdomain hosting'],
      isActive: true,
      isPopular: false,
      sortOrder: 1,
      aiProviderId: openai.id,
      builderId: builder.id,
      monthlyBuildCredits: 50000,
      allowUserAiApiKey: false,
      maxProjects: 3,
      enableSubdomains: true,
      maxSubdomainsPerUser: 3,
      allowPrivateVisibility: false,
      enableCustomDomains: false,
      enableFirebase: false,
      enableFileStorage: false,
    },
  });

  const proPlan = await prisma.plan.upsert({
    where: { slug: 'pro' },
    update: {},
    create: {
      name: 'Pro',
      slug: 'pro',
      description: 'For serious builders',
      price: 29,
      billingPeriod: 'monthly',
      features: ['Unlimited projects', '500,000 build credits/month', 'Custom domains', 'Firebase integration', 'Own API key'],
      isActive: true,
      isPopular: true,
      sortOrder: 2,
      aiProviderId: openai.id,
      builderId: builder.id,
      monthlyBuildCredits: 500000,
      allowUserAiApiKey: true,
      maxProjects: null,
      enableSubdomains: true,
      maxSubdomainsPerUser: null,
      allowPrivateVisibility: true,
      enableCustomDomains: true,
      maxCustomDomainsPerUser: 5,
      enableFirebase: true,
      allowUserFirebaseConfig: false,
      enableFileStorage: true,
      maxStorageMb: BigInt(1024),
      maxFileSizeMb: 10,
      allowedFileTypes: ['image/*', 'application/pdf', 'video/*'],
    },
  });

  const businessPlan = await prisma.plan.upsert({
    where: { slug: 'business' },
    update: {},
    create: {
      name: 'Business',
      slug: 'business',
      description: 'For agencies and power users',
      price: 99,
      billingPeriod: 'monthly',
      features: ['Unlimited everything', '2,000,000 build credits/month', 'Custom Firebase', 'Priority support'],
      isActive: true,
      isPopular: false,
      sortOrder: 3,
      aiProviderId: anthropic.id,
      builderId: builder.id,
      monthlyBuildCredits: BigInt(2000000),
      allowUserAiApiKey: true,
      maxProjects: null,
      enableSubdomains: true,
      maxSubdomainsPerUser: null,
      allowPrivateVisibility: true,
      enableCustomDomains: true,
      maxCustomDomainsPerUser: null,
      enableFirebase: true,
      allowUserFirebaseConfig: true,
      enableFileStorage: true,
      maxStorageMb: BigInt(10240),
      maxFileSizeMb: 50,
      allowedFileTypes: ['*'],
    },
  });

  // ── Templates ───────────────────────────────────────────────
  const templates = [
    { name: 'Blank', slug: 'blank', description: 'Start from scratch', isSystem: true, sortOrder: 1 },
    { name: 'Landing Page', slug: 'landing-page', description: 'Marketing landing page', isSystem: true, sortOrder: 2 },
    { name: 'Portfolio', slug: 'portfolio', description: 'Personal portfolio', isSystem: true, sortOrder: 3 },
    { name: 'SaaS Dashboard', slug: 'saas-dashboard', description: 'SaaS product dashboard', isSystem: true, sortOrder: 4 },
    { name: 'E-commerce', slug: 'ecommerce', description: 'Online store', isSystem: true, sortOrder: 5 },
  ];

  for (const t of templates) {
    await prisma.template.upsert({
      where: { slug: t.slug },
      update: {},
      create: { ...t, isActive: true },
    });
  }

  // ── System Settings Defaults ────────────────────────────────
  const defaults = [
    { key: 'app_name', value: 'WebSwiftAI', type: 'string', group: 'general' },
    { key: 'app_url', value: 'http://localhost:3000', type: 'string', group: 'general' },
    { key: 'registration_enabled', value: 'true', type: 'boolean', group: 'auth' },
    { key: 'email_verification_required', value: 'true', type: 'boolean', group: 'auth' },
    { key: 'default_ai_provider_id', value: String(openai.id), type: 'integer', group: 'ai' },
    { key: 'credits_reset_day', value: '1', type: 'integer', group: 'ai' },
    { key: 'referral_enabled', value: 'false', type: 'boolean', group: 'referral' },
    { key: 'referral_credits_per_signup', value: '0', type: 'integer', group: 'referral' },
    { key: 'referral_commission_percent', value: '20', type: 'integer', group: 'referral' },
    { key: 'project_trash_days', value: '30', type: 'integer', group: 'general' },
    { key: 'audit_log_retention_days', value: '90', type: 'integer', group: 'gdpr' },
    { key: 'cookie_consent_enabled', value: 'true', type: 'boolean', group: 'gdpr' },
    { key: 'account_deletion_grace_days', value: '7', type: 'integer', group: 'gdpr' },
  ];

  for (const s of defaults) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  // ── Languages ───────────────────────────────────────────────
  const languages = [
    { name: 'English', code: 'en', nativeName: 'English', flag: '🇺🇸', isDefault: true },
    { name: 'Spanish', code: 'es', nativeName: 'Español', flag: '🇪🇸' },
    { name: 'French', code: 'fr', nativeName: 'Français', flag: '🇫🇷' },
    { name: 'German', code: 'de', nativeName: 'Deutsch', flag: '🇩🇪' },
    { name: 'Portuguese', code: 'pt', nativeName: 'Português', flag: '🇧🇷' },
    { name: 'Arabic', code: 'ar', nativeName: 'العربية', flag: '🇸🇦', isRtl: true },
    { name: 'Chinese', code: 'zh', nativeName: '中文', flag: '🇨🇳' },
    { name: 'Japanese', code: 'ja', nativeName: '日本語', flag: '🇯🇵' },
    { name: 'Russian', code: 'ru', nativeName: 'Русский', flag: '🇷🇺' },
    { name: 'Indonesian', code: 'id', nativeName: 'Bahasa Indonesia', flag: '🇮🇩' },
  ];

  for (const lang of languages) {
    await prisma.language.upsert({
      where: { code: lang.code },
      update: {},
      create: { ...lang, isActive: true, isRtl: lang.isRtl ?? false, isDefault: lang.isDefault ?? false },
    });
  }

  // ── Plugins — configured with real env credentials, set active ─
  const stripeConfig = encryptConfig(JSON.stringify({
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY ?? '',
    secretKey: process.env.STRIPE_SECRET_KEY ?? '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
  }));

  const paypalConfig = encryptConfig(JSON.stringify({
    clientId: process.env.PAYPAL_CLIENT_ID ?? '',
    clientSecret: process.env.PAYPAL_CLIENT_SECRET ?? '',
    mode: process.env.PAYPAL_MODE ?? 'sandbox',
  }));

  const bankConfig = encryptConfig(JSON.stringify({
    bankName: 'WebSwiftAI Bank',
    accountNumber: '1234567890',
    instructions: 'Transfer to the above account and include your reference number.',
  }));

  const plugins = [
    {
      name: 'Stripe',
      slug: 'stripe',
      type: 'payment_gateway',
      class: 'gateways/stripe/stripe.plugin',
      version: '1.0.0',
      status: 'active' as const,
      config: stripeConfig,
      metadata: { description: 'Accept payments via Stripe', configSchema: [
        { name: 'publishableKey', label: 'Publishable Key', type: 'text', required: true },
        { name: 'secretKey', label: 'Secret Key', type: 'password', required: true, sensitive: true },
        { name: 'webhookSecret', label: 'Webhook Secret', type: 'password', required: true, sensitive: true },
      ]},
    },
    {
      name: 'PayPal',
      slug: 'paypal',
      type: 'payment_gateway',
      class: 'gateways/paypal/paypal.plugin',
      version: '1.0.0',
      status: 'active' as const,
      config: paypalConfig,
      metadata: { description: 'Accept payments via PayPal', configSchema: [
        { name: 'clientId', label: 'Client ID', type: 'text', required: true },
        { name: 'clientSecret', label: 'Client Secret', type: 'password', required: true, sensitive: true },
        { name: 'mode', label: 'Mode', type: 'select', options: ['sandbox', 'live'], default: 'sandbox' },
      ]},
    },
    {
      name: 'Bank Transfer',
      slug: 'bank_transfer',
      type: 'payment_gateway',
      class: 'gateways/bank-transfer/bankTransfer.plugin',
      version: '1.0.0',
      status: 'active' as const,
      config: bankConfig,
      metadata: { description: 'Accept manual bank transfer payments', configSchema: [
        { name: 'bankName', label: 'Bank Name', type: 'text', required: true },
        { name: 'accountNumber', label: 'Account Number', type: 'text', required: true },
        { name: 'instructions', label: 'Payment Instructions', type: 'textarea', required: true },
      ]},
    },
  ];

  for (const plugin of plugins) {
    await prisma.plugin.upsert({
      where: { slug: plugin.slug },
      update: { status: plugin.status, config: plugin.config, metadata: plugin.metadata },
      create: plugin,
    });
  }

  // ── Landing Page Sections ───────────────────────────────────
  const landingSections = [
    {
      type: 'hero',
      sortOrder: 1,
      contents: [
        { field: 'headline', value: 'Build stunning websites with AI' },
        { field: 'subheadline', value: 'Describe your idea and let AI build a fully functional website in minutes. No code required.' },
        { field: 'primary_cta_label', value: 'Get started free' },
        { field: 'cta_link', value: '/register' },
      ],
      items: [],
    },
    {
      type: 'features',
      sortOrder: 2,
      contents: [
        { field: 'headline', value: 'Everything you need to build faster' },
        { field: 'subheadline', value: 'Powerful features designed for modern teams and solo builders alike.' },
      ],
      items: [
        { itemKey: 'feature-1', sortOrder: 1, data: { icon: 'Zap', title: 'Lightning Fast', description: 'Generate complete websites in seconds, not hours.' } },
        { itemKey: 'feature-2', sortOrder: 2, data: { icon: 'Sparkles', title: 'AI-Powered', description: 'State-of-the-art AI models write clean, production-ready code.' } },
        { itemKey: 'feature-3', sortOrder: 3, data: { icon: 'Globe', title: 'Instant Publishing', description: 'Deploy to a live subdomain with one click.' } },
      ],
    },
    {
      type: 'pricing',
      sortOrder: 3,
      contents: [
        { field: 'headline', value: 'Simple, transparent pricing' },
        { field: 'subheadline', value: 'No hidden fees. Cancel anytime.' },
      ],
      items: [
        {
          itemKey: 'plan-free',
          sortOrder: 1,
          data: {
            plan_name: 'Free',
            price: '0',
            period: '/month',
            cta_button_text: 'Get started',
            features: ['3 projects', '50,000 build credits/month', 'Subdomain hosting'],
          },
        },
        {
          itemKey: 'plan-pro',
          sortOrder: 2,
          data: {
            plan_name: 'Pro',
            price: '29',
            period: '/month',
            cta_button_text: 'Start Pro',
            features: ['Unlimited projects', '500,000 build credits/month', 'Custom domains', 'Firebase integration', 'Own API key'],
          },
        },
        {
          itemKey: 'plan-business',
          sortOrder: 3,
          data: {
            plan_name: 'Business',
            price: '99',
            period: '/month',
            cta_button_text: 'Contact sales',
            features: ['Unlimited everything', '2,000,000 build credits/month', 'Custom Firebase', 'Priority support'],
          },
        },
      ],
    },
    {
      type: 'testimonials',
      sortOrder: 4,
      contents: [
        { field: 'headline', value: 'Loved by builders worldwide' },
      ],
      items: [
        {
          itemKey: 'testimonial-1',
          sortOrder: 1,
          data: {
            reviewer_name: 'Alex Johnson',
            role: 'Founder at LaunchFast',
            reviewer_image_url: '',
            review_text: 'I built and launched my SaaS landing page in under 20 minutes. Absolutely incredible.',
          },
        },
        {
          itemKey: 'testimonial-2',
          sortOrder: 2,
          data: {
            reviewer_name: 'Sarah Chen',
            role: 'Freelance Designer',
            reviewer_image_url: '',
            review_text: 'My clients are amazed at how quickly I can deliver polished websites now.',
          },
        },
        {
          itemKey: 'testimonial-3',
          sortOrder: 3,
          data: {
            reviewer_name: 'Marcus Rivera',
            role: 'CTO at Stackly',
            reviewer_image_url: '',
            review_text: 'The code quality is surprisingly clean. It actually follows best practices.',
          },
        },
      ],
    },
    {
      type: 'faq',
      sortOrder: 5,
      contents: [
        { field: 'headline', value: 'Frequently asked questions' },
      ],
      items: [
        {
          itemKey: 'faq-1',
          sortOrder: 1,
          data: { question: 'Do I need to know how to code?', answer: 'Not at all. Just describe what you want in plain English and the AI handles the rest.' },
        },
        {
          itemKey: 'faq-2',
          sortOrder: 2,
          data: { question: 'Can I use my own domain?', answer: 'Yes — custom domains are available on Pro and Business plans.' },
        },
        {
          itemKey: 'faq-3',
          sortOrder: 3,
          data: { question: 'What are build credits?', answer: 'Build credits are consumed each time the AI generates or modifies your website. Credits reset monthly.' },
        },
        {
          itemKey: 'faq-4',
          sortOrder: 4,
          data: { question: 'Can I cancel anytime?', answer: 'Yes. There are no long-term contracts. Cancel from your billing settings at any time.' },
        },
      ],
    },
    {
      type: 'cta',
      sortOrder: 6,
      contents: [
        { field: 'headline', value: 'Ready to build something amazing?' },
        { field: 'subheadline', value: 'Join thousands of builders shipping faster with AI.' },
        { field: 'cta_button_text', value: 'Start for free' },
        { field: 'cta_link', value: '/register' },
      ],
      items: [],
    },
    {
      type: 'stats',
      sortOrder: 7,
      contents: [
        { field: 'headline', value: 'Trusted by the numbers' },
      ],
      items: [
        { itemKey: 'stat-1', sortOrder: 1, data: { value: '10,000+', label: 'Active Users' } },
        { itemKey: 'stat-2', sortOrder: 2, data: { value: '50,000+', label: 'Websites Built' } },
        { itemKey: 'stat-3', sortOrder: 3, data: { value: '99.9%', label: 'Uptime' } },
        { itemKey: 'stat-4', sortOrder: 4, data: { value: '<30s', label: 'Avg. Build Time' } },
      ],
    },
  ];

  for (const section of landingSections) {
    const created = await prisma.landingSection.upsert({
      where: { type: section.type },
      update: { sortOrder: section.sortOrder },
      create: { type: section.type, sortOrder: section.sortOrder, isEnabled: true },
    });

    for (const content of section.contents) {
      await prisma.landingContent.upsert({
        where: { sectionId_locale_field: { sectionId: created.id, locale: 'en', field: content.field } },
        update: { value: content.value },
        create: { sectionId: created.id, locale: 'en', field: content.field, value: content.value },
      });
    }

    for (const item of section.items) {
      await prisma.landingItem.upsert({
        where: { sectionId_locale_itemKey: { sectionId: created.id, locale: 'en', itemKey: item.itemKey } },
        update: { data: item.data, sortOrder: item.sortOrder },
        create: { sectionId: created.id, locale: 'en', itemKey: item.itemKey, sortOrder: item.sortOrder, isEnabled: true, data: item.data },
      });
    }
  }

  // ── Dummy Users for demo data ───────────────────────────────
  const demoPassword = await bcrypt.hash('demo123!', 12);
  const demoUsers = [
    { name: 'Jordan Davis', email: 'j.davis@corp.com' },
    { name: 'Elena Lang', email: 'elena.l@studio.io' },
    { name: 'Marcus Thorne', email: 'm.thorne@indie.dev' },
    { name: 'Sarah Kim', email: 'skim@velocity.net' },
    { name: 'Marcus Holloway', email: 'marcus.h@example.com' },
    { name: 'Sarah Chen', email: 's.chen@design.co' },
    { name: 'David Miller', email: 'david@millertank.io' },
    { name: 'Elena Rodriguez', email: 'elena.r@fintech.es' },
  ];

  const createdUsers: { id: number; name: string }[] = [];
  for (const u of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        name: u.name,
        email: u.email,
        password: demoPassword,
        role: 'user',
        status: 'active',
        emailVerifiedAt: new Date(),
        planId: proPlan.id,
        buildCredits: 500000,
      },
    });
    createdUsers.push({ id: user.id, name: user.name });
  }

  // ── Dummy Subscriptions ──────────────────────────────────────
  const subDefs = [
    { userIdx: 0, plan: proPlan,      status: 'active' as const,    method: 'stripe' as const,        amount: 29,    extId: 'sub_stripe_jordan_001',  startsAt: new Date('2024-01-12'), endsAt: new Date('2025-01-12') },
    { userIdx: 1, plan: businessPlan, status: 'pending' as const,   method: 'bank_transfer' as const, amount: 99,    extId: null,                     startsAt: new Date('2023-03-05'), endsAt: new Date('2024-05-05') },
    { userIdx: 2, plan: freePlan,     status: 'active' as const,    method: 'paypal' as const,        amount: 0,     extId: 'sub_paypal_marcus_001',  startsAt: new Date('2024-05-18'), endsAt: new Date('2024-05-25') },
    { userIdx: 3, plan: proPlan,      status: 'active' as const,    method: 'stripe' as const,        amount: 29,    extId: 'sub_stripe_sarah_001',   startsAt: new Date('2024-02-01'), endsAt: new Date('2025-02-01') },
  ];

  const createdSubs: number[] = [];
  for (const s of subDefs) {
    const existing = await prisma.subscription.findFirst({
      where: { userId: createdUsers[s.userIdx].id, planId: s.plan.id },
    });
    if (!existing) {
      const sub = await prisma.subscription.create({
        data: {
          userId: createdUsers[s.userIdx].id,
          planId: s.plan.id,
          status: s.status,
          amount: s.amount,
          paymentMethod: s.method,
          gateway: s.method,
          externalSubscriptionId: s.extId,
          startsAt: s.startsAt,
          endsAt: s.endsAt,
        },
      });
      createdSubs.push(sub.id);
    } else {
      createdSubs.push(existing.id);
    }
  }

  // ── Dummy Transactions ───────────────────────────────────────
  const txDefs = [
    // Pending bank transfer — triggers the amber banner
    { userIdx: 4, subIdx: 1, txId: 'TRX-99421-BT', status: 'pending' as const,    method: 'bank_transfer' as const, amount: 12400, type: 'subscription_new' as const,      date: new Date('2023-10-24') },
    // Stripe completed
    { userIdx: 5, subIdx: 0, txId: 'TRX-88210-ST', status: 'completed' as const,  method: 'stripe' as const,        amount: 49,    type: 'subscription_new' as const,      date: new Date('2023-10-23') },
    // PayPal completed
    { userIdx: 6, subIdx: 2, txId: 'TRX-88194-PP', status: 'completed' as const,  method: 'paypal' as const,        amount: 299,   type: 'subscription_renewal' as const,  date: new Date('2023-10-23') },
    // Stripe failed
    { userIdx: 7, subIdx: 3, txId: 'TRX-88052-ST', status: 'failed' as const,     method: 'stripe' as const,        amount: 490,   type: 'subscription_renewal' as const,  date: new Date('2023-10-22') },
    // Another pending bank transfer
    { userIdx: 1, subIdx: 1, txId: 'TRX-99422-BT', status: 'pending' as const,    method: 'bank_transfer' as const, amount: 2400,  type: 'subscription_new' as const,      date: new Date('2023-10-21') },
    // Stripe completed
    { userIdx: 0, subIdx: 0, txId: 'TRX-88100-ST', status: 'completed' as const,  method: 'stripe' as const,        amount: 849,   type: 'subscription_new' as const,      date: new Date('2024-01-12') },
    // PayPal completed
    { userIdx: 3, subIdx: 3, txId: 'TRX-88200-PP', status: 'completed' as const,  method: 'paypal' as const,        amount: 79,    type: 'subscription_renewal' as const,  date: new Date('2024-02-01') },
    // Refunded
    { userIdx: 2, subIdx: 2, txId: 'TRX-88300-ST', status: 'refunded' as const,   method: 'stripe' as const,        amount: 29,    type: 'refund' as const,                date: new Date('2024-03-15') },
  ];

  for (const t of txDefs) {
    await prisma.transaction.upsert({
      where: { transactionId: t.txId },
      update: {},
      create: {
        transactionId: t.txId,
        userId: createdUsers[t.userIdx].id,
        subscriptionId: createdSubs[t.subIdx] ?? undefined,
        amount: t.amount,
        currency: 'USD',
        status: t.status,
        type: t.type,
        paymentMethod: t.method,
        transactionDate: t.date,
        metadata: t.method === 'bank_transfer'
          ? { reference: `WSA-${t.date.toISOString().slice(0,10).replace(/-/g,'')}-${t.txId.slice(-6)}` }
          : {},
      },
    });
  }

  console.log('Seed complete.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
