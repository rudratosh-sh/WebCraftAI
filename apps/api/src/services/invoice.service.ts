import PDFDocument from 'pdfkit';
import prisma from '../lib/prisma';

/**
 * Generate an invoice PDF for a completed transaction.
 *
 * @param transactionId - The transaction's numeric ID
 * @param userId - The requesting user's ID (for ownership check)
 * @returns PDF buffer
 * @throws 404 if transaction not found
 * @throws 403 if transaction belongs to a different user
 */
export async function generateInvoicePdf(transactionId: number, userId: number): Promise<Buffer> {
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      user: { select: { id: true, name: true, email: true } },
      subscription: {
        include: {
          plan: { select: { name: true, billingPeriod: true } },
        },
      },
    },
  });

  if (!transaction) {
    const err: any = new Error('Transaction not found');
    err.status = 404;
    err.code = 'transaction/not-found';
    throw err;
  }

  if (transaction.userId !== userId) {
    const err: any = new Error('Access denied');
    err.status = 403;
    err.code = 'transaction/access-denied';
    throw err;
  }

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc
      .fontSize(24)
      .font('Helvetica-Bold')
      .text('WebSwiftAI', 50, 50)
      .fontSize(10)
      .font('Helvetica')
      .fillColor('#666666')
      .text('Invoice', 50, 80);

    // Invoice details
    doc
      .fillColor('#000000')
      .fontSize(12)
      .font('Helvetica-Bold')
      .text('Invoice Details', 50, 120)
      .font('Helvetica')
      .fontSize(10)
      .text(`Invoice Number: ${transaction.transactionId}`, 50, 140)
      .text(`Date: ${new Date(transaction.transactionDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 50, 155)
      .text(`Payment Method: ${transaction.paymentMethod.replace(/_/g, ' ')}`, 50, 170);

    // Customer details
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .text('Bill To', 50, 210)
      .font('Helvetica')
      .fontSize(10)
      .text(transaction.user.name, 50, 230)
      .text(transaction.user.email, 50, 245);

    // Line items
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .text('Description', 50, 290)
      .text('Amount', 450, 290, { align: 'right' });

    doc
      .moveTo(50, 305)
      .lineTo(550, 305)
      .stroke();

    const planName = transaction.subscription?.plan?.name ?? 'Subscription';
    const billingPeriod = transaction.subscription?.plan?.billingPeriod ?? '';
    const description = billingPeriod ? `${planName} (${billingPeriod})` : planName;

    doc
      .font('Helvetica')
      .fontSize(10)
      .text(description, 50, 315)
      .text(`${transaction.currency} ${transaction.amount.toString()}`, 450, 315, { align: 'right' });

    doc
      .moveTo(50, 335)
      .lineTo(550, 335)
      .stroke();

    // Total
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .text('Total', 350, 355)
      .text(`${transaction.currency} ${transaction.amount.toString()}`, 450, 355, { align: 'right' });

    // Status
    doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor('#16a34a')
      .text(`Status: ${transaction.status.toUpperCase()}`, 50, 400);

    // Footer
    doc
      .fillColor('#666666')
      .fontSize(9)
      .text('Thank you for your business.', 50, 700, { align: 'center' })
      .text('WebSwiftAI — webswiftai.com', 50, 715, { align: 'center' });

    doc.end();
  });
}
