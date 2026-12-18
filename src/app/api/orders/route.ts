import { NextResponse } from 'next/server';
import { getAllOrders, getOrderById, createOrder, updateOrder, ExtendedOrder } from '@/lib/serverStore';
import { notifyOrderPlaced, notifyDocumentsApproved, notifyCertificateReleased } from '@/lib/notifications';
import { requireRole, addOrderAccessCookie, sanitizeOrderForResponse, SessionUser } from '@/lib/authSession';

function isCustomerOrderOwner(order: ExtendedOrder, session: SessionUser): boolean {
  const orderEmail = (order.auth?.email || '').trim().toLowerCase();
  const sessionEmail = (session.email || '').trim().toLowerCase();
  if (orderEmail && sessionEmail && orderEmail === sessionEmail) return true;

  const orderMobile = (order.auth?.mobile || '').replace(/\D/g, '').slice(-10);
  const sessionMobile = (session.mobile || '').replace(/\D/g, '').slice(-10);
  if (orderMobile && sessionMobile && orderMobile === sessionMobile) return true;

  return false;
}

export async function GET(request: Request) {
  const { session, errorResponse } = requireRole(request, ['admin', 'partner', 'customer']);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const mobile = searchParams.get('mobile');
    const email = searchParams.get('email');
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    let orders = getAllOrders();

    // Enforce strict tenant isolation for customer sessions
    if (session.role === 'customer') {
      orders = orders.filter((o) => isCustomerOrderOwner(o, session));
    }

    if (mobile) {
      const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
      orders = orders.filter((o) => {
        const orderMobile = (o.auth?.mobile || '').replace(/\D/g, '').slice(-10);
        return orderMobile === cleanMobile;
      });
    }

    if (email) {
      orders = orders.filter((o) => o.auth?.email?.toLowerCase() === email.toLowerCase());
    }

    if (status) {
      orders = orders.filter((o) => (o.status || '').toLowerCase().includes(status.toLowerCase()));
    }

    if (search) {
      const q = search.toLowerCase();
      orders = orders.filter(
        (o) =>
          (o.orderId || '').toLowerCase().includes(q) ||
          (o.company?.primaryName || '').toLowerCase().includes(q) ||
          (o.auth?.name || '').toLowerCase().includes(q)
      );
    }

    const safeOrders = orders.map(sanitizeOrderForResponse);
    return NextResponse.json({ success: true, data: safeOrders, orders: safeOrders, count: safeOrders.length });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.company || !body.auth) {
      return NextResponse.json({ success: false, error: 'Missing company or auth details' }, { status: 400 });
    }

    // Force server-controlled initial verification state regardless of client payload
    const sanitizedBody = {
      ...body,
      status: 'Pending Admin Verification',
      adminApproved: false,
      docVerificationStatus: 'Pending Admin Verification' as const,
      certificateUploaded: false,
    };

    const newOrder = createOrder(sanitizedBody);
    if (newOrder) {
      notifyOrderPlaced(newOrder).catch((err) => console.error('Failed to dispatch notifyOrderPlaced:', err));
    }

    const response = NextResponse.json({ success: true, data: newOrder }, { status: 201 });
    return addOrderAccessCookie(request, response, newOrder.orderId);
  } catch (error) {
    console.error('Order creation error:', error);
    return NextResponse.json({ success: false, error: 'Failed to create order' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const { session, errorResponse } = requireRole(request, ['admin', 'partner', 'customer']);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const id = body.orderId || body.id;
    if (!id) {
      return NextResponse.json({ success: false, error: 'Order ID is required' }, { status: 400 });
    }

    const existing = getOrderById(id);
    if (!existing) {
      return NextResponse.json({ success: false, error: `Order #${id} not found` }, { status: 404 });
    }

    let updates: Record<string, any> = { ...body };

    if (session.role === 'customer') {
      if (!isCustomerOrderOwner(existing, session)) {
        return NextResponse.json({ success: false, error: 'Forbidden: you do not own this order.' }, { status: 403 });
      }
      // Customers may only update safe dossier notes/pending docs
      updates = {};
      if (typeof body.docsPending === 'string') updates.docsPending = body.docsPending;
      if (typeof body.notes === 'string') updates.notes = body.notes;
    } else if (body.action === 'release_certificate') {
      if (session.role !== 'admin' && session.role !== 'partner') {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }
      updates = {
        ...updates,
        certificateUploaded: true,
        status: 'Incorporated & Completed',
        docsPending: 'None (Completed)',
        coiReleasedAt: new Date().toISOString(),
      };
    }

    const updated = updateOrder(id, updates);
    if (!updated) {
      return NextResponse.json({ success: false, error: `Order #${id} not found` }, { status: 404 });
    }

    if (session.role !== 'customer') {
      if (body.adminApproved === true || body.docVerificationStatus === 'Approved') {
        notifyDocumentsApproved(updated).catch((err) => console.error('Failed to dispatch notifyDocumentsApproved:', err));
      }
      if (body.action === 'release_certificate' || body.certificateUploaded === true) {
        notifyCertificateReleased(updated, body.cin).catch((err) => console.error('Failed to dispatch notifyCertificateReleased:', err));
      }
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Order update error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update order' }, { status: 500 });
  }
}
