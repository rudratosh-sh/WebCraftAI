// Demo seed — runs as plain Node.js (no TypeScript needed)
'use strict';

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

function encryptConfig(plaintext) {
  const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv.toString('base64'), authTag.toString('base64'), encrypted.toString('base64')].join(':');
}

const prisma = new PrismaClient();

async function seed() {
  // ── Update plugins with encrypted real credentials ──────────
  const stripeConfig = encryptConfig(JSON.stringify({
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '',
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  }));
  const paypalConfig = encryptConfig(JSON.stringify({
    clientId: process.env.PAYPAL_CLIENT_ID || '',
    clientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
    mode: process.env.PAYPAL_MODE || 'sandbox',
  }));
  const bankConfig = encryptConfig(JSON.stringify({
    bankName: 'WebSwiftAI Bank',
    accountNumber: '1234567890',
    instructions: 'Transfer to the above account and include your reference number.',
  }));

  await prisma.plugin.update({ where: { slug: 'stripe' },       data: { status: 'active', config: stripeConfig } });
  await prisma.plugin.update({ where: { slug: 'paypal' },       data: { status: 'active', config: paypalConfig } });
  await prisma.plugin.update({ where: { slug: 'bank_transfer' },data: { status: 'active', config: bankConfig } });
  console.log('✓ Plugins configured with encrypted credentials');

  // ── Get plans ────────────────────────────────────────────────
  const proPlan      = await prisma.plan.findUnique({ where: { slug: 'pro' } });
  const businessPlan = await prisma.plan.findUnique({ where: { slug: 'business' } });
  const freePlan     = await prisma.plan.findUnique({ where: { slug: 'free' } });

  // ── Demo users ───────────────────────────────────────────────
  const demoPassword = await bcrypt.hash('demo123!', 12);
  const demoUserDefs = [
    { name: 'Jordan Davis',    email: 'j.davis@corp.com' },
    { name: 'Elena Lang',      email: 'elena.l@studio.io' },
    { name: 'Marcus Thorne',   email: 'm.thorne@indie.dev' },
    { name: 'Sarah Kim',       email: 'skim@velocity.net' },
    { name: 'Marcus Holloway', email: 'marcus.h@example.com' },
    { name: 'Sarah Chen',      email: 's.chen@design.co' },
    { name: 'David Miller',    email: 'david@millertank.io' },
    { name: 'Elena Rodriguez', email: 'elena.r@fintech.es' },
  ];

  const users = [];
  for (const u of demoUserDefs) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        name: u.name, email: u.email, password: demoPassword,
        role: 'user', status: 'active', emailVerifiedAt: new Date(),
        planId: proPlan.id, buildCredits: 500000,
      },
    });
    users.push(user);
  }
  console.log(`✓ ${users.length} demo users created`);

  // ── Subscriptions ────────────────────────────────────────────
  const subDefs = [
    { ui: 0, plan: proPlan,      status: 'active',  method: 'stripe',        amount: 29,   extId: 'sub_stripe_jordan_001', starts: new Date('2024-01-12'), ends: new Date('2025-01-12') },
    { ui: 1, plan: businessPlan, status: 'pending', method: 'bank_transfer', amount: 99,   extId: null,                    starts: new Date('2023-03-05'), ends: new Date('2024-05-05') },
    { ui: 2, plan: freePlan,     status: 'active',  method: 'paypal',        amount: 0,    extId: 'sub_paypal_marcus_001', starts: new Date('2024-05-18'), ends: new Date('2024-05-25') },
    { ui: 3, plan: proPlan,      status: 'active',  method: 'stripe',        amount: 29,   extId: 'sub_stripe_sarah_001',  starts: new Date('2024-02-01'), ends: new Date('2025-02-01') },
  ];

  const subs = [];
  for (const s of subDefs) {
    const existing = await prisma.subscription.findFirst({ where: { userId: users[s.ui].id, planId: s.plan.id } });
    if (!existing) {
      const sub = await prisma.subscription.create({
        data: {
          userId: users[s.ui].id, planId: s.plan.id,
          status: s.status, amount: s.amount,
          paymentMethod: s.method, gateway: s.method,
          externalSubscriptionId: s.extId,
          startsAt: s.starts, endsAt: s.ends,
        },
      });
      subs.push(sub.id);
    } else {
      subs.push(existing.id);
    }
  }
  console.log(`✓ ${subs.length} subscriptions created`);

  // ── Transactions ─────────────────────────────────────────────
  const txDefs = [
    { ui: 4, si: 1, id: 'TRX-99421-BT', status: 'pending',   method: 'bank_transfer', amount: 12400, type: 'subscription_new',     date: new Date('2023-10-24') },
    { ui: 5, si: 0, id: 'TRX-88210-ST', status: 'completed', method: 'stripe',        amount: 49,    type: 'subscription_new',     date: new Date('2023-10-23') },
    { ui: 6, si: 2, id: 'TRX-88194-PP', status: 'completed', method: 'paypal',        amount: 299,   type: 'subscription_renewal', date: new Date('2023-10-23') },
    { ui: 7, si: 3, id: 'TRX-88052-ST', status: 'failed',    method: 'stripe',        amount: 490,   type: 'subscription_renewal', date: new Date('2023-10-22') },
    { ui: 1, si: 1, id: 'TRX-99422-BT', status: 'pending',   method: 'bank_transfer', amount: 2400,  type: 'subscription_new',     date: new Date('2023-10-21') },
    { ui: 0, si: 0, id: 'TRX-88100-ST', status: 'completed', method: 'stripe',        amount: 849,   type: 'subscription_new',     date: new Date('2024-01-12') },
    { ui: 3, si: 3, id: 'TRX-88200-PP', status: 'completed', method: 'paypal',        amount: 79,    type: 'subscription_renewal', date: new Date('2024-02-01') },
    { ui: 2, si: 2, id: 'TRX-88300-ST', status: 'refunded',  method: 'stripe',        amount: 29,    type: 'refund',               date: new Date('2024-03-15') },
  ];

  for (const t of txDefs) {
    await prisma.transaction.upsert({
      where: { transactionId: t.id },
      update: {},
      create: {
        transactionId: t.id,
        userId: users[t.ui].id,
        subscriptionId: subs[t.si] || undefined,
        amount: t.amount, currency: 'USD',
        status: t.status, type: t.type,
        paymentMethod: t.method,
        transactionDate: t.date,
        metadata: t.method === 'bank_transfer'
          ? { reference: 'WSA-' + t.date.toISOString().slice(0,10).replace(/-/g,'') + '-' + t.id.slice(-6) }
          : {},
      },
    });
  }
  console.log(`✓ ${txDefs.length} transactions created`);
  console.log('Demo seed complete!');
}

seed()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
