// Comprehensive Security, SEO & Functional API Verification Suite for CorporateFilings
const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:3000';

function extractSessionCookie(res) {
  const setCookie = res.headers.get('set-cookie') || '';
  const match = setCookie.match(/cf_session=([^;]+)/);
  return match ? `cf_session=${match[1]}` : '';
}

async function runTests() {
  console.log('==================================================');
  console.log('🚀 STARTING SECURITY, SEO & API VERIFICATION SUITE');
  console.log('Target: ' + BASE_URL);
  console.log('==================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // -----------------------------------------------------------------
    // TEST GROUP 1: SEO, Metadata, Favicon, Manifest & Brand Assets
    // -----------------------------------------------------------------
    console.log('--- TEST GROUP 1: SEO, Metadata & Visual Assets ---');
    for (const assetPath of [
      '/robots.txt',
      '/sitemap.xml',
      '/manifest.json',
      '/manifest.webmanifest',
      '/favicon.ico',
      '/icon.svg',
      '/og-image.png',
      '/images/brand-logo-light.svg',
      '/images/brand-logo-dark.svg',
      '/images/badges/mca-v3.svg',
      '/images/badges/uidai-masking.svg',
      '/images/badges/razorpay-secured.svg',
      '/images/badges/icici-banking.svg',
      '/images/badges/icsi-network.svg',
    ]) {
      const res = await fetch(`${BASE_URL}${assetPath}`);
      assert(res.status === 200, `GET ${assetPath} returns 200 (got ${res.status})`);
    }

    const homeRes = await fetch(`${BASE_URL}/`);
    assert(homeRes.headers.get('x-frame-options') === 'DENY', 'Security header X-Frame-Options: DENY present');
    assert(homeRes.headers.get('x-content-type-options') === 'nosniff', 'Security header X-Content-Type-Options: nosniff present');
    assert(Boolean(homeRes.headers.get('content-security-policy')), 'Security header Content-Security-Policy present');
    const homeHtml = await homeRes.text();
    assert(homeHtml.includes('rel="canonical"'), 'Homepage contains canonical link tag');
    assert(homeHtml.includes('property="og:title"'), 'Homepage contains og:title meta tag');
    assert(homeHtml.includes('name="twitter:card"'), 'Homepage contains twitter:card meta tag');
    assert(homeHtml.includes('application/ld+json'), 'Homepage contains JSON-LD structured data');
    assert(homeHtml.includes('<img '), 'Homepage renders <img> tags for logo/trust badges');

    // -----------------------------------------------------------------
    // TEST GROUP 2: Unauthenticated Security & RBAC Boundaries
    // -----------------------------------------------------------------
    console.log('\n--- TEST GROUP 2: Unauthenticated RBAC & Auth Hardening ---');
    for (const protectedPath of [
      '/api/callbacks',
      '/api/customers',
      '/api/settings',
      '/api/orders',
      '/api/partners',
      '/api/tickets',
      '/api/password-requests',
      '/api/customer/emails?email=client@example.com',
    ]) {
      const res = await fetch(`${BASE_URL}${protectedPath}`);
      assert(res.status === 401, `Unauthenticated GET ${protectedPath} blocked with 401 (got ${res.status})`);
    }

    const badAdminLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'admin@corporatefilings.in', password: '12345', mode: 'admin' }),
    });
    assert(badAdminLogin.status === 401, `Fake admin password rejected with 401 (got ${badAdminLogin.status})`);

    const badPartnerLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'partner.ca@corporatefilings.in', password: '1234', mode: 'partner' }),
    });
    assert(badPartnerLogin.status === 401, `Fake partner password rejected with 401 (got ${badPartnerLogin.status})`);

    const badWebhook = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': 'simulation-test-signature',
      },
      body: JSON.stringify({ event: 'payment.captured' }),
    });
    assert(badWebhook.status === 401, `Razorpay webhook rejects spoofed signature with 401 (got ${badWebhook.status})`);

    // -----------------------------------------------------------------
    // TEST GROUP 3: Public Catalog & Lead Capture (/callbacks, /leads, /contact)
    // -----------------------------------------------------------------
    console.log('\n--- TEST GROUP 3: Public Services & Callback Lead Capture ---');
    const servicesRes = await fetch(`${BASE_URL}/api/services`);
    assert(servicesRes.status === 200, `GET /api/services status 200 (got ${servicesRes.status})`);
    const servicesData = await servicesRes.json();
    assert(Array.isArray(servicesData.data) && servicesData.data.length > 0, `GET /api/services returned ${servicesData.data?.length} items`);

    for (const leadEndpoint of ['/api/callbacks', '/api/leads', '/api/contact']) {
      const leadRes = await fetch(`${BASE_URL}${leadEndpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Audit Test Founder',
          mobile: '9820088888',
          service: 'Private Limited Company',
          city: 'Mumbai',
        }),
      });
      assert(leadRes.status === 201, `POST ${leadEndpoint} created lead with 201 (got ${leadRes.status})`);
    }

    // -----------------------------------------------------------------
    // TEST GROUP 4: Admin Authenticated Operations
    // -----------------------------------------------------------------
    console.log('\n--- TEST GROUP 4: Authenticated Admin Operations ---');
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'admin@corporatefilings.in',
        password: process.env.ADMIN_PASSWORD || 'Admin@2026',
        mode: 'admin',
      }),
    });
    assert(adminLoginRes.status === 200, `Admin login status 200 (got ${adminLoginRes.status})`);
    const adminCookie = extractSessionCookie(adminLoginRes);
    assert(Boolean(adminCookie), 'Admin login issued HttpOnly cf_session cookie');

    const adminHeaders = { 'Content-Type': 'application/json', Cookie: adminCookie };

    const cbAdminRes = await fetch(`${BASE_URL}/api/callbacks`, { headers: adminHeaders });
    assert(cbAdminRes.status === 200, `Admin GET /api/callbacks status 200`);
    const cbAdminData = await cbAdminRes.json();
    assert(Array.isArray(cbAdminData.callbacks) && cbAdminData.callbacks.length > 0, 'Admin sees persisted callback leads');

    const settingsRes = await fetch(`${BASE_URL}/api/settings`, { headers: adminHeaders });
    assert(settingsRes.status === 200, `Admin GET /api/settings status 200`);
    const settingsData = await settingsRes.json();
    assert(String(settingsData.data?.razorpayKeySecret || '').includes('••••'), 'Settings masks razorpayKeySecret');

    const customersRes = await fetch(`${BASE_URL}/api/customers`, { headers: adminHeaders });
    assert(customersRes.status === 200, `Admin GET /api/customers status 200`);
    const customersData = await customersRes.json();
    assert(
      Array.isArray(customersData.data) && customersData.data.every((c) => c.password === undefined),
      'Customers API never exposes password field'
    );

    const createOrderRes = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        auth: { mobile: '9820099999', email: 'deepcheck@corporatefilings.com', name: 'Deep Test Founder', isVerified: true },
        company: { entityType: 'pvt_ltd', stateCode: 'MH', authorizedCapital: 1000000, directorCount: 2, primaryName: 'Deep Test Innovations Pvt Ltd', industry: 'it' },
        directors: [{ id: 'dir-deep-1', fullName: 'Deep Test Founder', panNumber: 'ABCDE1234F', isDigiLockerVerified: true }],
        pricing: { baseFee: 2499, stampDuty: 1000, rocFee: 0, dscFee: 1200, taxableSubtotal: 3699, gstAmount: 666, totalAmount: 5365 },
        paymentStatus: 'success',
        paymentMethod: 'Test Card',
      }),
    });
    assert(createOrderRes.status === 201, `POST /api/orders created order with 201`);
    const createdOrderId = (await createOrderRes.json()).data?.orderId;
    assert(Boolean(createdOrderId), `Created order ID: ${createdOrderId}`);

    const patchOrderRes = await fetch(`${BASE_URL}/api/orders/${createdOrderId}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ adminApproved: true, docVerificationStatus: 'Approved' }),
    });
    assert(patchOrderRes.status === 200, `Admin PATCH /api/orders/${createdOrderId} status 200`);

    // -----------------------------------------------------------------
    // TEST GROUP 5: Customer Isolation & Role Enforcement
    // -----------------------------------------------------------------
    console.log('\n--- TEST GROUP 5: Customer RBAC & Tenant Isolation ---');
    const custLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '9876543210', password: 'client123' }),
    });
    assert(custLoginRes.status === 200, `Customer login status 200 (got ${custLoginRes.status})`);
    const custCookie = extractSessionCookie(custLoginRes);
    const custHeaders = { 'Content-Type': 'application/json', Cookie: custCookie };

    const custAdminCheck = await fetch(`${BASE_URL}/api/customers`, { headers: custHeaders });
    assert(custAdminCheck.status === 403, `Customer blocked from GET /api/customers with 403 (got ${custAdminCheck.status})`);

    const custCallbacksCheck = await fetch(`${BASE_URL}/api/callbacks`, { headers: custHeaders });
    assert(custCallbacksCheck.status === 403, `Customer blocked from GET /api/callbacks with 403 (got ${custCallbacksCheck.status})`);

    const custOrdersRes = await fetch(`${BASE_URL}/api/orders`, { headers: custHeaders });
    assert(custOrdersRes.status === 200, `Customer GET /api/orders status 200`);
    const custOrdersData = await custOrdersRes.json();
    assert(
      Array.isArray(custOrdersData.data) && custOrdersData.data.every((o) => !String(o.orderId).includes(createdOrderId)),
      'Customer cannot see another founder order'
    );
    assert(
      Array.isArray(custOrdersData.data) &&
        custOrdersData.data.every((o) => !Array.isArray(o.directors) || o.directors.every((d) => !d.panNumber || d.panNumber.includes('****'))),
      'Orders API masks director PAN numbers consistently'
    );

    const adminPassReqRes = await fetch(`${BASE_URL}/api/password-requests`, { headers: adminHeaders });
    const adminPassReqData = await adminPassReqRes.json();
    assert(
      adminPassReqRes.status === 200 &&
        Array.isArray(adminPassReqData.data) &&
        adminPassReqData.data.every((r) => !r.generatedPassword && !r.emailDispatchDetails?.plainPassword),
      'Password requests API never exposes plaintext passwords'
    );

    console.log('\n==================================================');
    console.log(`📊 FINAL TEST REPORT: ${passed} PASSED / ${failed} FAILED`);
    console.log('==================================================');
    process.exit(failed > 0 ? 1 : 0);
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  }
}

runTests();
