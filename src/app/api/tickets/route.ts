import { NextResponse } from 'next/server';
import { getAllTickets, createTicket, updateTicket } from '@/lib/serverStore';
import { requireRole } from '@/lib/authSession';

export async function GET(request: Request) {
  const { session, errorResponse } = requireRole(request, ['admin', 'partner', 'customer']);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const customer = searchParams.get('customer');
    let tickets = getAllTickets();

    if (session.role === 'customer') {
      const sName = session.name.toLowerCase();
      tickets = tickets.filter((t) => t.customerName.toLowerCase() === sName);
    }

    if (status) {
      tickets = tickets.filter((t) => t.status.toLowerCase() === status.toLowerCase());
    }
    if (customer && session.role !== 'customer') {
      tickets = tickets.filter((t) => t.customerName.toLowerCase().includes(customer.toLowerCase()));
    }

    return NextResponse.json({ success: true, data: tickets, count: tickets.length });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch tickets' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { session, errorResponse } = requireRole(request, ['admin', 'partner', 'customer']);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    if (!body.subject) {
      return NextResponse.json({ success: false, error: 'Subject is required' }, { status: 400 });
    }

    const ticket = createTicket({
      customerName: session.role === 'customer' ? session.name : body.customerName || session.name,
      subject: String(body.subject).trim().slice(0, 200),
      category: String(body.category || 'General Query').trim().slice(0, 80),
      message: String(body.message || '').trim().slice(0, 2000),
    });

    return NextResponse.json({ success: true, data: ticket }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to create ticket' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const { session, errorResponse } = requireRole(request, ['admin', 'partner', 'customer']);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: 'Ticket ID required' }, { status: 400 });
    }

    if (session.role === 'customer') {
      const owned = getAllTickets().find(
        (t) => t.id === body.id && t.customerName.toLowerCase() === session.name.toLowerCase()
      );
      if (!owned) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }
    }

    const updated = updateTicket(body.id, body);
    if (!updated) {
      return NextResponse.json({ success: false, error: 'Ticket not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to update ticket' }, { status: 500 });
  }
}
