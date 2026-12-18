import { NextResponse } from 'next/server';
import {
  getAllPasswordRequests,
  createPasswordRequest,
  adminResetCustomerPassword,
  updatePasswordRequest,
  PasswordResetRequest,
} from '@/lib/serverStore';
import { requireRole } from '@/lib/authSession';

function redactForCustomer(req: PasswordResetRequest) {
  return {
    id: req.id,
    customerId: req.customerId,
    customerName: req.customerName,
    customerEmail: req.customerEmail,
    customerMobile: req.customerMobile,
    companyName: req.companyName,
    reason: req.reason,
    urgency: req.urgency,
    status: req.status,
    createdAt: req.createdAt,
    updatedAt: req.updatedAt,
    adminNotes: req.adminNotes,
    emailDispatched: req.emailDispatched,
  };
}

export async function GET(request: Request) {
  const { session, errorResponse } = requireRole(request, ['admin', 'customer']);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email');
    const status = searchParams.get('status');

    let requests = getAllPasswordRequests();

    if (session.role === 'customer') {
      const sessionEmail = session.email.toLowerCase();
      const sessionMobile = (session.mobile || '').replace(/\D/g, '').slice(-10);
      requests = requests.filter(
        (r) =>
          r.customerEmail.toLowerCase() === sessionEmail ||
          (sessionMobile && r.customerMobile.replace(/\D/g, '').endsWith(sessionMobile))
      );
    } else if (email) {
      requests = requests.filter(
        (r) =>
          r.customerEmail.toLowerCase() === email.toLowerCase() ||
          r.customerMobile.includes(email)
      );
    }

    if (status) {
      requests = requests.filter((r) => r.status.toLowerCase() === status.toLowerCase());
    }

    const payload = session.role === 'admin' ? requests : requests.map(redactForCustomer);

    return NextResponse.json({
      success: true,
      data: payload,
      count: payload.length,
    });
  } catch (error) {
    console.error('Failed to get password requests:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error while fetching password requests' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (!body.customerEmail || !body.customerName || !body.reason) {
      return NextResponse.json(
        { success: false, error: 'Customer name, email, and reason for reset are required.' },
        { status: 400 }
      );
    }

    const created = createPasswordRequest({
      customerName: String(body.customerName).trim().slice(0, 120),
      customerEmail: String(body.customerEmail).trim().slice(0, 160),
      customerMobile: String(body.customerMobile || '').trim().slice(0, 20),
      companyName: String(body.companyName || 'Corporate Client').trim().slice(0, 140),
      reason: String(body.reason).trim().slice(0, 300),
      urgency: body.urgency === 'Urgent' ? 'Urgent' : 'Normal',
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Password change request submitted successfully to Administrator.',
        data: redactForCustomer(created),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Failed to create password request:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to submit password request' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const { session, errorResponse } = requireRole(request, ['admin']);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { requestId, action, newPassword, adminNotes } = body;

    if (!requestId) {
      return NextResponse.json(
        { success: false, error: 'Request ID is required' },
        { status: 400 }
      );
    }

    if (action === 'admin_reset') {
      if (!newPassword || String(newPassword).length < 6) {
        return NextResponse.json(
          { success: false, error: 'A valid new password (at least 6 characters) must be provided.' },
          { status: 400 }
        );
      }

      const result = adminResetCustomerPassword({
        requestId,
        newPassword,
        adminEmail: session.email,
        adminNotes: adminNotes || 'Administrator verified and dispatched new credentials.',
      });

      if (!result) {
        return NextResponse.json(
          { success: false, error: 'Password request not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        message: `Password changed successfully! Automated statutory email containing updated credentials has been dispatched to ${result.request.customerEmail}.`,
        data: result.request,
        emailDispatched: result.emailDispatched,
      });
    }

    if (body.status || body.adminNotes) {
      const updated = updatePasswordRequest(requestId, {
        status: body.status,
        adminNotes: body.adminNotes,
      });
      return NextResponse.json({ success: true, data: updated });
    }

    return NextResponse.json(
      { success: false, error: 'Invalid action specified' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Failed to update password request:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process password request' },
      { status: 500 }
    );
  }
}
