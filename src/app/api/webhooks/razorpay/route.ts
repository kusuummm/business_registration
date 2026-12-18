import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSettings, getOrderById, updateOrder } from '@/lib/serverStore';
import { notifyOrderPlaced } from '@/lib/notifications';
import { timingSafeStringEqual } from '@/lib/authSession';

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature') || '';
    const settings = getSettings();
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || settings.razorpayKeySecret || '';

    const allowSimulation = process.env.ALLOW_WEBHOOK_SIMULATION === 'true';

    if (!allowSimulation) {
      if (!signature || !webhookSecret) {
        return NextResponse.json(
          { success: false, error: 'Missing webhook signature or secret configuration' },
          { status: 401 }
        );
      }

      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');

      if (!timingSafeStringEqual(expectedSignature, signature)) {
        console.error('Invalid Razorpay webhook signature');
        return NextResponse.json(
          { success: false, error: 'Cryptographic signature mismatch' },
          { status: 401 }
        );
      }
    }

    const payload = JSON.parse(rawBody);
    const event = payload.event;
    console.log(`[RAZORPAY WEBHOOK RECEIVED] Event: ${event} | Event ID: ${payload.id || 'EVT-TEST'}`);

    if (event === 'payment.captured' || event === 'order.paid') {
      const paymentEntity = payload.payload?.payment?.entity || payload.payment || {};
      const orderId = paymentEntity.notes?.orderId || paymentEntity.description || payload.orderId;

      if (orderId) {
        const order = getOrderById(orderId);
        if (order) {
          updateOrder(orderId, {
            paymentStatus: 'success',
            paymentMethod: paymentEntity.method || 'Razorpay UPI',
            paymentTransactionId: paymentEntity.id || `pay_${Date.now()}`,
          });

          await notifyOrderPlaced(order);
          console.log(`[WEBHOOK SUCCESS] Order #${orderId} marked as PAID.`);
        }
      }
    }

    if (event === 'payment.failed') {
      const paymentEntity = payload.payload?.payment?.entity || {};
      const orderId = paymentEntity.notes?.orderId;
      if (orderId) {
        updateOrder(orderId, { paymentStatus: 'failed' });
        console.warn(`[WEBHOOK PAYMENT FAILED] Order #${orderId} payment failed.`);
      }
    }

    if (event === 'refund.processed') {
      const refundEntity = payload.payload?.refund?.entity || {};
      console.log(`[WEBHOOK REFUND PROCESSED] Refund ID: ${refundEntity.id}`);
    }

    return NextResponse.json({
      success: true,
      event,
      verified: true,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json(
      { success: false, error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
