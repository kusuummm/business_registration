import { NextResponse } from 'next/server';
import { getAllCallbacks, createCallback, updateCallbackStatus } from '@/lib/serverStore';
import { requireRole } from '@/lib/authSession';

export async function GET(request: Request) {
  const { errorResponse } = requireRole(request, ['admin']);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    let callbacks = getAllCallbacks();
    if (status) {
      callbacks = callbacks.filter((c) => c.status.toLowerCase() === status.toLowerCase());
    }
    return NextResponse.json({ success: true, data: callbacks, callbacks, count: callbacks.length });
  } catch (error) {
    console.error('Callback GET error:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch callbacks' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const cleanName = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const cleanMobile = typeof body.mobile === 'string' ? body.mobile.replace(/\D/g, '').slice(-10) : '';
    const cleanService = typeof body.service === 'string' ? body.service.trim().slice(0, 120) : 'Private Limited Company';
    const cleanCity = typeof body.city === 'string' ? body.city.trim().slice(0, 80) : 'India';

    if (cleanName.length < 2 || cleanMobile.length < 10) {
      return NextResponse.json(
        { success: false, error: 'Valid name (min 2 chars) and 10-digit mobile number are required.' },
        { status: 400 }
      );
    }

    const lead = createCallback({
      name: cleanName,
      mobile: cleanMobile,
      service: cleanService || 'Private Limited Company',
      city: cleanCity || 'India',
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Callback request recorded successfully.',
        data: lead,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Callback POST error:', error);
    return NextResponse.json({ success: false, error: 'Failed to record callback request.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const { errorResponse } = requireRole(request, ['admin']);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    if (!body.id || !body.status) {
      return NextResponse.json({ success: false, error: 'Lead ID and status required' }, { status: 400 });
    }
    const updated = updateCallbackStatus(body.id, body.status);
    if (!updated) {
      return NextResponse.json({ success: false, error: 'Lead not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Callback PATCH error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update callback' }, { status: 500 });
  }
}
