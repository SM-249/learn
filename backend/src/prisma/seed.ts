import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Haftusaar database...');

  // Company Settings
  await prisma.companySettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      name: 'Haftusaar Demo Company',
      gstin: '29AABCS1429B1Z1',
      pan: 'AABCS1429B',
      address: '123 Business Avenue, Koramangala',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560034',
      phone: '+91 9876543210',
      email: 'info@haftusaar.com',
      website: 'https://haftusaar.com',
      currency: 'INR',
      invoicePrefix: 'INV',
      quotePrefix: 'QUO',
      receiptPrefix: 'RCP',
      paymentTerms: 'Net 30',
      footerNote: 'Thank you for your business! All disputes subject to Bangalore jurisdiction.',
      bankName: 'HDFC Bank',
      bankAccount: '1234567890123456',
      bankIfsc: 'HDFC0001234',
      bankBranch: 'Koramangala',
      upiId: 'haftusaar@hdfc',
    },
  });

  // Admin user
  const hashedPass = await bcrypt.hash('Admin@123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@haftusaar.com' },
    update: { password: hashedPass },
    create: {
      name: 'Admin User',
      email: 'admin@haftusaar.com',
      password: hashedPass,
      role: 'ADMIN',
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@haftusaar.com' },
    update: { password: await bcrypt.hash('Manager@123', 12) },
    create: {
      name: 'Sales Manager',
      email: 'manager@haftusaar.com',
      password: await bcrypt.hash('Manager@123', 12),
      role: 'MANAGER',
    },
  });

  const staff = await prisma.user.upsert({
    where: { email: 'staff@haftusaar.com' },
    update: { password: await bcrypt.hash('Staff@123', 12) },
    create: {
      name: 'Sales Staff',
      email: 'staff@haftusaar.com',
      password: await bcrypt.hash('Staff@123', 12),
      role: 'STAFF',
    },
  });

  // Lead Sources
  const sources = ['Website', 'Referral', 'Cold Call', 'Social Media', 'Exhibition'];
  for (const name of sources) {
    await prisma.leadSource.upsert({
      where: { name },
      update: {},
      create: { name, type: 'WEBSITE' },
    });
  }

  // Pipeline Stages
  const stages = [
    { name: 'New', color: '#6366f1', order: 1, probability: 10 },
    { name: 'Contacted', color: '#3b82f6', order: 2, probability: 25 },
    { name: 'Proposal Sent', color: '#f59e0b', order: 3, probability: 50 },
    { name: 'Negotiation', color: '#f97316', order: 4, probability: 75 },
    { name: 'Closed Won', color: '#22c55e', order: 5, probability: 100, isDefault: true },
    { name: 'Closed Lost', color: '#ef4444', order: 6, probability: 0 },
  ];
  for (const stage of stages) {
    await prisma.pipelineStage.create({ data: stage }).catch(() => {});
  }

  // Sample Companies
  const companies = ['TechNova Solutions', 'Greenfield Industries', 'MarketPulse Analytics', 'BuildSmart Infra', 'FinEdge Capital'];
  const createdCompanies = [];
  for (const name of companies) {
    const company = await prisma.company.create({
      data: {
        name,
        gstin: `29XXXXX${Math.floor(Math.random() * 9999)}X1Z1`,
        email: `info@${name.toLowerCase().replace(/\s+/g, '')}.com`,
        phone: `+91 ${9000000000 + Math.floor(Math.random() * 999999999)}`,
        city: 'Bangalore',
        state: 'Karnataka',
        healthScore: 60 + Math.floor(Math.random() * 40),
        totalRevenue: Math.floor(Math.random() * 500000),
      },
    });
    createdCompanies.push(company);

    // Primary contact
    await prisma.contact.create({
      data: {
        companyId: company.id,
        name: `Contact at ${name}`,
        email: `contact@${name.toLowerCase().replace(/\s+/g, '')}.com`,
        role: 'Decision Maker',
        isPrimary: true,
      },
    });
  }

  // Sample Leads
  const leadNames = ['Ravi Kumar', 'Priya Sharma', 'Amit Patel', 'Sunita Rao', 'Vikram Singh'];
  const source = await prisma.leadSource.findFirst({ where: { name: 'Website' } });
  for (const name of leadNames) {
    await prisma.lead.create({
      data: {
        name,
        email: `${name.toLowerCase().replace(' ', '.')}@example.com`,
        phone: `+91 ${9000000000 + Math.floor(Math.random() * 999999999)}`,
        company: 'Sample Corp',
        serviceInterest: 'CRM Implementation',
        estimatedValue: 50000 + Math.floor(Math.random() * 200000),
        status: ['NEW', 'CONTACTED', 'QUALIFIED'][Math.floor(Math.random() * 3)] as any,
        sourceId: source?.id,
        assignedToId: [admin.id, manager.id, staff.id][Math.floor(Math.random() * 3)],
      },
    });
  }

  // Sample Deals
  for (let i = 0; i < 5; i++) {
    await prisma.deal.create({
      data: {
        title: `Deal #${i + 1} — ${companies[i]}`,
        value: 100000 + Math.floor(Math.random() * 900000),
        probability: [10, 25, 50, 75, 100][Math.floor(Math.random() * 5)],
        stage: ['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'NEGOTIATION', 'CLOSED_WON'][i] as any,
        companyId: createdCompanies[i].id,
        assignedToId: [admin.id, manager.id, staff.id][i % 3],
        closeDate: new Date(Date.now() + i * 7 * 24 * 60 * 60 * 1000),
      },
    });
  }

  // Email Templates
  const emailTemplates = [
    { name: 'Welcome', trigger: 'WELCOME', subject: 'Welcome to {{company_name}}!', body: '<p>Hi {{name}}, welcome aboard!</p>' },
    { name: 'Quote Delivery', trigger: 'QUOTE_DELIVERY', subject: 'Your Quotation {{quote_number}}', body: '<p>Please find attached your quotation.</p>' },
    { name: 'Invoice Sent', trigger: 'INVOICE_SENT', subject: 'Invoice {{invoice_number}}', body: '<p>Please find your invoice attached.</p>' },
    { name: 'Payment Reminder', trigger: 'PAYMENT_REMINDER', subject: 'Payment Reminder - {{invoice_number}}', body: '<p>This is a reminder for your overdue payment.</p>' },
    { name: 'Payment Received', trigger: 'PAYMENT_RECEIVED', subject: 'Payment Received - Receipt {{receipt_number}}', body: '<p>Thank you for your payment!</p>' },
    { name: 'Follow-Up', trigger: 'FOLLOW_UP', subject: 'Following Up — {{subject}}', body: '<p>Just checking in...</p>' },
  ];

  for (const tpl of emailTemplates) {
    await prisma.emailTemplate.upsert({
      where: { name: tpl.name },
      update: {},
      create: tpl,
    });
  }

  console.log('✅ Seed complete!');
  console.log('');
  console.log('🔑 Login credentials:');
  console.log('  Admin:   admin@haftusaar.com   / Admin@123');
  console.log('  Manager: manager@haftusaar.com / Manager@123');
  console.log('  Staff:   staff@haftusaar.com   / Staff@123');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
