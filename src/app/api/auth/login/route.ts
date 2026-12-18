import { NextResponse } from 'next/server';
import { verifyCustomerPassword } from '@/lib/serverStore';
import { setSessionCookie, timingSafeStringEqual } from '@/lib/authSession';

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@corporatefilings.in').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@2026';

const PARTNER_ACCOUNTS = [
  {
    email: (process.env.PARTNER_EMAIL || 'partner.ca@corporatefilings.in').trim().toLowerCase(),
    name: 'CA Manish Agrawal (FCA)',
  },
  {
    email: 'ca.manish@corporatefilings.in',
    name: 'CA Manish Agrawal (FCA)',
  },
  {
    email: 'cs.meera@corporatefilings.in',
    name: 'CS Meera Iyer (FCS)',
  },
];
const PARTNER_PASSWORD = process.env.PARTNER_PASSWORD || 'partner123';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { identifier, password, mode } = body;

    const cleanId = (identifier || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    if (!cleanId || !cleanPass) {
      return NextResponse.json(
        { success: false, error: 'Please enter both identifier and password.' },
        { status: 400 }
      );
    }

    // 1. ADMIN AUTHENTICATION (Strict credential check)
    const isAdminIdentifier =
      cleanId === ADMIN_EMAIL ||
      cleanId.includes('admin') ||
      cleanId === 'root' ||
      cleanId.startsWith('adm-') ||
      cleanId.startsWith('adm_');

    if (mode === 'admin' || isAdminIdentifier) {
      const validEmail = timingSafeStringEqual(cleanId, ADMIN_EMAIL);
      const validPassword = timingSafeStringEqual(cleanPass, ADMIN_PASSWORD);
      if (!validEmail || !validPassword) {
        return NextResponse.json(
          { success: false, error: 'Invalid Administrator email or password.' },
          { status: 401 }
        );
      }

      const response = NextResponse.json({
        success: true,
        role: 'admin',
        user: {
          email: ADMIN_EMAIL,
          name: 'Master Security Administrator',
          role: 'admin',
        },
        message: 'Master Administrator authenticated successfully.',
        redirectUrl: '/admin',
      });

      return setSessionCookie(response, {
        role: 'admin',
        email: ADMIN_EMAIL,
        name: 'Master Security Administrator',
      });
    }

    // 2. PARTNER AUTHENTICATION (Strict credential check)
    const matchedPartner = PARTNER_ACCOUNTS.find((p) => p.email === cleanId);
    const isPartnerIdentifier =
      Boolean(matchedPartner) ||
      cleanId.includes('partner') ||
      cleanId.startsWith('ca.') ||
      cleanId.startsWith('cs.') ||
      cleanId.startsWith('adv.');

    if (mode === 'partner' || isPartnerIdentifier) {
      if (!matchedPartner || !timingSafeStringEqual(cleanPass, PARTNER_PASSWORD)) {
        return NextResponse.json(
          { success: false, error: 'Invalid Partner email or password.' },
          { status: 401 }
        );
      }

      const response = NextResponse.json({
        success: true,
        role: 'partner',
        user: {
          email: matchedPartner.email,
          name: matchedPartner.name,
          role: 'partner',
        },
        message: 'CA/CS Partner authenticated successfully.',
        redirectUrl: '/partner',
      });

      return setSessionCookie(response, {
        role: 'partner',
        email: matchedPartner.email,
        name: matchedPartner.name,
      });
    }

    // 3. DYNAMIC CUSTOMER AUTHENTICATION
    const result = verifyCustomerPassword(identifier, cleanPass);

    if (!result.success || !result.user) {
      return NextResponse.json(
        { success: false, error: result.error || 'Authentication failed' },
        { status: 401 }
      );
    }

    const userPayload = {
      name: result.user.name || 'Registered Founder',
      email: result.user.email || cleanId,
      mobile: result.user.mobile || '9876543210',
      companyName: result.user.companyName || 'TechNova Solutions Pvt Ltd',
      passwordLastChangedAt: result.user.passwordLastChangedAt,
    };

    const response = NextResponse.json({
      success: true,
      role: 'customer',
      user: userPayload,
      message: 'Client Portal authenticated successfully.',
      redirectUrl: '/customer',
    });

    return setSessionCookie(response, {
      role: 'customer',
      email: userPayload.email,
      name: userPayload.name,
      mobile: userPayload.mobile,
      companyName: userPayload.companyName,
    });
  } catch (error) {
    console.error('Login authentication error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error during authentication.' },
      { status: 500 }
    );
  }
}
