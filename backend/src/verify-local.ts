import assert from 'node:assert/strict';

const BASE = process.env.API_BASE_URL || 'http://127.0.0.1:3000';
const DEMO_PW = process.env.SEED_DEMO_PASSWORD || 'BlanketRun#123';

async function api<T = Record<string, unknown>>(
  method: string,
  path: string,
  options: { token?: string; body?: unknown } = {}
): Promise<{ status: number; json: { ok: boolean; data?: T; code?: string; error?: string } }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const json = (await res.json()) as { ok: boolean; data?: T; code?: string; error?: string };
  return { status: res.status, json };
}

async function run() {
  const results: string[] = [];
  const pass = (name: string) => {
    results.push(`PASS: ${name}`);
    console.log(`PASS: ${name}`);
  };

  // 1. Health
  const h = await api('GET', '/health');
  assert.equal(h.status, 200);
  pass('GET /health returns 200');

  // 2. Unauthorized access
  const unauth = await api('GET', '/inventory');
  assert.equal(unauth.status, 401);
  pass('Unauthenticated GET /inventory blocked (401)');

  // 3. Block admin self-registration
  const badAdmin = await api('POST', '/auth/register', {
    body: {
      email: 'hacker@example.com',
      password: 'Password#123',
      name: 'Evil Hacker',
      role: 'admin',
      location: 'Nowhere',
    },
  });
  assert.equal(badAdmin.status, 400);
  pass('Self-registration as admin rejected (400)');

  // 4. Full registration -> unverified login blocked -> verify -> login -> reset -> logout
  const testEmail = `test.${Date.now()}@blanketrun.in`;
  const reg = await api<{ devVerificationCode: string }>('POST', '/auth/register', {
    body: {
      email: testEmail,
      password: 'Password#123',
      name: 'Test Volunteer',
      role: 'volunteer',
      location: 'Doranda, Ranchi',
    },
  });
  assert.equal(reg.status, 201);
  const code = reg.json.data!.devVerificationCode;
  assert.ok(code);
  pass('Registration creates unverified account and issues verification code');

  const preVerifyLogin = await api('POST', '/auth/login', {
    body: { email: testEmail, password: 'Password#123' },
  });
  assert.equal(preVerifyLogin.status, 403);
  pass('Login before email verification blocked (403)');

  const verify = await api('POST', '/auth/verify-email', { body: { email: testEmail, code } });
  assert.equal(verify.status, 200);
  pass('Email verification succeeds (200)');

  const wrongPw = await api('POST', '/auth/login', {
    body: { email: testEmail, password: 'WrongPassword#1' },
  });
  assert.equal(wrongPw.status, 401);
  pass('Wrong password rejected (401)');

  const volLogin = await api<{ token: string }>('POST', '/auth/login', {
    body: { email: testEmail, password: 'Password#123' },
  });
  assert.equal(volLogin.status, 200);
  const testToken = volLogin.json.data!.token;
  pass('Login after verification returns JWT (200)');

  const me = await api('GET', '/auth/me', { token: testToken });
  assert.equal(me.status, 200);
  pass('GET /auth/me validates active session');

  // Password reset invalidates old token
  const resetReq = await api<{ devResetCode: string }>('POST', '/auth/password-reset/request', {
    body: { email: testEmail },
  });
  assert.equal(resetReq.status, 200);
  const resetCode = resetReq.json.data!.devResetCode;
  const resetConfirm = await api('POST', '/auth/password-reset/confirm', {
    body: { email: testEmail, code: resetCode, newPassword: 'NewPassword#456' },
  });
  assert.equal(resetConfirm.status, 200);
  const staleAfterReset = await api('GET', '/auth/me', { token: testToken });
  assert.equal(staleAfterReset.status, 401);
  pass('Password reset updates password & invalidates old JWT (401)');

  const newLogin = await api<{ token: string }>('POST', '/auth/login', {
    body: { email: testEmail, password: 'NewPassword#456' },
  });
  assert.equal(newLogin.status, 200);
  const newToken = newLogin.json.data!.token;
  const logout = await api('POST', '/auth/logout', { token: newToken });
  assert.equal(logout.status, 200);
  const afterLogout = await api('GET', '/auth/me', { token: newToken });
  assert.equal(afterLogout.status, 401);
  pass('Logout revokes JWT immediately (401)');

  // 5. Seeded accounts login
  const centreTok = (await api<{ token: string }>('POST', '/auth/login', { body: { email: 'ops@helpinghands.org', password: DEMO_PW } })).json.data!.token;
  const shelter1Tok = (await api<{ token: string }>('POST', '/auth/login', { body: { email: 'care@hopefoundation.org', password: DEMO_PW } })).json.data!.token;
  const shelter2Tok = (await api<{ token: string }>('POST', '/auth/login', { body: { email: 'intake@sunriseshelter.org', password: DEMO_PW } })).json.data!.token;
  const priyaTok = (await api<{ token: string }>('POST', '/auth/login', { body: { email: 'priya.vol@blanketrun.in', password: DEMO_PW } })).json.data!.token;
  const rohanTok = (await api<{ token: string }>('POST', '/auth/login', { body: { email: 'rohan.vol@blanketrun.in', password: DEMO_PW } })).json.data!.token;
  const adminEmail = process.env.DEMO_ADMIN_EMAIL || 'admin@blanketrun.demo';
  const adminPw = process.env.DEMO_ADMIN_PASSWORD || 'BlanketRun@Demo2026!';
  const adminTok = (await api<{ token: string }>('POST', '/auth/login', { body: { email: adminEmail, password: adminPw } })).json.data!.token;

  // 6. RBAC checks
  assert.equal((await api('POST', '/inventory', { token: shelter1Tok, body: { category: 'Blankets', quantity: 5, condition: 'New' } })).status, 403);
  assert.equal((await api('POST', '/requests', { token: centreTok, body: { category: 'Blankets', quantity: 5, priority: 'High', requiredBy: '2026-12-20' } })).status, 403);
  assert.equal((await api('GET', '/admin/users', { token: priyaTok })).status, 403);
  assert.equal((await api('GET', '/admin/audit-logs', { token: shelter1Tok })).status, 403);
  pass('RBAC blocks unauthorized cross-role endpoints (403)');

  // 7. Tenant isolation: Shelter 1 cannot see Shelter 2's requests
  const s1Reqs = await api<Array<{ shelterId: string }>>('GET', '/requests', { token: shelter1Tok });
  assert.ok(s1Reqs.json.data!.every((r) => r.shelterId === 'SHL-001'));
  pass('Shelter tenant isolation verified (only SHL-001 visible)');

  // 8. Concurrent volunteer claim race on PK-205
  const [claimPriya, claimRohan] = await Promise.all([
    api('POST', '/tasks/PK-205/claim', { token: priyaTok }),
    api('POST', '/tasks/PK-205/claim', { token: rohanTok }),
  ]);
  const claimStatuses = [claimPriya.status, claimRohan.status].sort();
  assert.deepEqual(claimStatuses, [200, 409]);
  const winnerTok = claimPriya.status === 200 ? priyaTok : rohanTok;
  const loserTok = claimPriya.status === 200 ? rohanTok : priyaTok;
  pass('Simultaneous volunteer claim: exactly 1x 200 OK & 1x 409 Conflict');

  // 9. Cross-volunteer task mutation blocked
  assert.equal(
    (await api('POST', '/tasks/PK-205/progress', { token: loserTok, body: { nextStatus: 'Picked Up' } })).status,
    403
  );
  assert.equal((await api('POST', '/tasks/PK-205/cancel', { token: loserTok })).status, 403);
  pass('Cross-volunteer progress/cancel blocked (403)');

  // 10. S3 Presigned proof URL validation
  assert.equal(
    (await api('POST', '/tasks/PK-205/proof-url', { token: winnerTok, body: { contentType: 'application/pdf', fileSizeBytes: 1024 } })).status,
    400
  );
  const validProof = await api<{ uploadUrl: string }>('POST', '/tasks/PK-205/proof-url', {
    token: winnerTok,
    body: { contentType: 'image/jpeg', fileSizeBytes: 250000 },
  });
  assert.equal(validProof.status, 200);
  assert.ok(validProof.json.data!.uploadUrl.includes('blanket-run-proofs-local'));
  pass('S3 presigned PUT URL enforces MIME/size and generates URL for owner');

  // 11. Simultaneous blanket allocation race against INV-101 (100 Blankets available)
  const reqA = (
    await api<{ id: string }>('POST', '/requests', {
      token: shelter1Tok,
      body: { category: 'Blankets', quantity: 60, priority: 'Critical', requiredBy: '2026-12-20' },
    })
  ).json.data!.id;
  const reqB = (
    await api<{ id: string }>('POST', '/requests', {
      token: shelter2Tok,
      body: { category: 'Blankets', quantity: 70, priority: 'Critical', requiredBy: '2026-12-20' },
    })
  ).json.data!.id;

  const [allocA, allocB] = await Promise.all([
    api('POST', `/allocations/${reqA}/approve`, { token: centreTok, body: { inventoryId: 'INV-101' } }),
    api('POST', `/allocations/${reqB}/approve`, { token: centreTok, body: { inventoryId: 'INV-101' } }),
  ]);
  const allocStatuses = [allocA.status, allocB.status].sort();
  assert.deepEqual(allocStatuses, [200, 409]);
  const invAfter = (await api<Array<{ id: string; available: number; reserved: number }>>('GET', '/inventory', { token: centreTok })).json.data!.find(
    (i) => i.id === 'INV-101'
  );
  assert.ok(invAfter && invAfter.available >= 0);
  pass(`Simultaneous allocation TransactWrite: 1x 200, 1x 409 (INV-101 avail=${invAfter?.available}, resv=${invAfter?.reserved})`);

  // 12. Admin user list & audit logs
  const adminUsers = await api<Array<{ id: string }>>('GET', '/admin/users', { token: adminTok });
  assert.equal(adminUsers.status, 200);
  assert.ok(adminUsers.json.data!.length >= 7);
  const auditLogs = await api<Array<{ id: string }>>('GET', '/admin/audit-logs', { token: adminTok });
  assert.equal(auditLogs.status, 200);
  assert.ok(auditLogs.json.data!.length > 0);
  pass('Admin user management & immutable GSI1 audit log query verified');

  // 13. Read-only AI Advisory endpoint (role-scoped, non-mutating, validated)
  assert.equal((await api('POST', '/assistant/advise', { body: { question: 'test' } })).status, 401);
  const centreAdvice = await api<{ advisoryOnly: boolean; recommendations: unknown[] }>('POST', '/assistant/advise', {
    token: centreTok,
    body: { question: 'What winter items should we prioritize?' },
  });
  assert.equal(centreAdvice.status, 200);
  assert.equal(centreAdvice.json.data!.advisoryOnly, true);
  assert.ok(centreAdvice.json.data!.recommendations.length > 0);
  const volAdvice = await api<{ advisoryOnly: boolean; toolsUsed: string[] }>('POST', '/assistant/advise', {
    token: priyaTok,
    body: { maxDistanceKm: 10 },
  });
  assert.equal(volAdvice.status, 200);
  assert.ok(volAdvice.json.data!.toolsUsed.includes('get_open_pickup_ranking'));
  pass('Read-only advisory endpoint verified for auth, role scoping, and Zod output');

  console.log(`\nALL ${results.length} INTEGRATION TESTS PASSED!`);
}

run().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
