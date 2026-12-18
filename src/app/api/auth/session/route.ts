import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/authSession';

export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    role: session.role,
    user: {
      role: session.role,
      email: session.email,
      name: session.name,
      mobile: session.mobile,
      companyName: session.companyName,
    },
  });
}
