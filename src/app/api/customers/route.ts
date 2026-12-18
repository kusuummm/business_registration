import { NextResponse } from 'next/server';
import { getAllCustomers, directAdminResetPassword, CustomerAccount } from '@/lib/serverStore';
import { requireRole } from '@/lib/authSession';

function sanitizeCustomer(customer: CustomerAccount) {
  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    mobile: customer.mobile,
    companyName: customer.companyName,
    passwordLastChangedAt: customer.passwordLastChangedAt,
    receivedEmailsCount: Array.isArray(customer.receivedEmails) ? customer.receivedEmails.length : 0,
  };
}

export async function GET(request: Request) {
  const { errorResponse } = requireRole(request, ['admin']);
  if (errorResponse) return errorResponse;

  try {
    const customers = getAllCustomers().map(sanitizeCustomer);
    return NextResponse.json({
      success: true,
      data: customers,
      count: customers.length,
    });
  } catch (error) {
    console.error('Failed to get customers:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve customers' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { session, errorResponse } = requireRole(request, ['admin']);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { customerEmail, newPassword, adminNotes } = body;

    if (!customerEmail || !newPassword || String(newPassword).length < 6) {
      return NextResponse.json(
        { success: false, error: 'Customer email and a new password (min 6 characters) are required' },
        { status: 400 }
      );
    }

    const result = directAdminResetPassword({
      customerEmail,
      newPassword,
      adminEmail: session.email,
      adminNotes: adminNotes || 'Direct administrator password reset',
    });

    return NextResponse.json({
      success: true,
      message: `Password reset successfully! Updated credentials email dispatched to ${customerEmail}.`,
      data: sanitizeCustomer(result.customer),
    });
  } catch (error) {
    console.error('Failed to execute direct customer password reset:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to execute reset' },
      { status: 500 }
    );
  }
}
