import { NextResponse } from 'next/server';
import { getOrderById, updateOrder, ExtendedOrder } from '@/lib/serverStore';
import { notifyDocumentsApproved, notifyCertificateReleased } from '@/lib/notifications';
import { getSessionFromRequest, hasOrderAccessCookie, requireRole, sanitizeOrderForResponse, SessionUser } from '@/lib/authSession';

function isCustomerOrderOwner(order: ExtendedOrder, session: SessionUser): boolean {
  const orderEmail = (order.auth?.email || '').trim().toLowerCase();
  const sessionEmail = (session.email || '').trim().toLowerCase();
  if (orderEmail && sessionEmail && orderEmail === sessionEmail) return true;

  const orderMobile = (order.auth?.mobile || '').replace(/\D/g, '').slice(-10);
  const sessionMobile = (session.mobile || '').replace(/\D/g, '').slice(-10);
  if (orderMobile && sessionMobile && orderMobile === sessionMobile) return true;

  return false;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = getSessionFromRequest(request);
    const hasAccessCookie = hasOrderAccessCookie(request, id);

    if (!session && !hasAccessCookie) {
      return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
    }

    const order = getOrderById(id);
    if (!order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    if (session && (session.role === 'admin' || session.role === 'partner')) {
      return NextResponse.json({ success: true, data: sanitizeOrderForResponse(order) });
    }

    if (hasAccessCookie || (session?.role === 'customer' && isCustomerOrderOwner(order, session))) {
      return NextResponse.json({ success: true, data: sanitizeOrderForResponse(order) });
    }

    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch order' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = requireRole(request, ['admin', 'partner', 'customer']);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();

    const existing = getOrderById(id);
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    let updates: Record<string, any> = { ...body };

    if (session.role === 'customer') {
      if (!isCustomerOrderOwner(existing, session)) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }
      updates = {};
      if (typeof body.docsPending === 'string') updates.docsPending = body.docsPending;
      if (typeof body.notes === 'string') updates.notes = body.notes;
    } else if (body.action === 'release_certificate') {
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
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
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
    return NextResponse.json({ success: false, error: 'Failed to update order' }, { status: 500 });
  }
}
