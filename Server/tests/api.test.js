process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-jest';
process.env.JWT_EXPIRES_IN = '1h';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/models/User');
const Runbook = require('../src/models/Runbook');
const Postmortem = require('../src/models/Postmortem');

const TEST_MONGO_URI =
  process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/runbook_test';

let adminToken;
let engineerToken;

beforeAll(async () => {
  await mongoose.connect(TEST_MONGO_URI);
  await Promise.all([
    Postmortem.deleteMany({}),
    Runbook.deleteMany({}),
    User.deleteMany({}),
  ]);

  const adminRes = await request(app).post('/api/auth/register').send({
    name: 'Test Admin',
    email: 'admin.test@runbook.dev',
    password: 'password123',
    role: 'admin',
  });
  adminToken = adminRes.body.data.token;

  const engineerRes = await request(app).post('/api/auth/register').send({
    name: 'Test Engineer',
    email: 'engineer.test@runbook.dev',
    password: 'password123',
    role: 'engineer',
  });
  engineerToken = engineerRes.body.data.token;
});

beforeEach(async () => {
  await Promise.all([Postmortem.deleteMany({}), Runbook.deleteMany({})]);
});

afterAll(async () => {
  await Promise.all([
    Postmortem.deleteMany({}),
    Runbook.deleteMany({}),
    User.deleteMany({}),
  ]);
  await mongoose.disconnect();
});

async function createSampleRunbook(token) {
  const res = await request(app)
    .post('/api/runbooks')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Database Connection Timeout',
      service: 'payments-api',
      severity: 'P1',
      errorType: 'ConnectionTimeout',
      content: '## Step 1\nCheck database pool utilization metrics.',
    });

  return res.body.data;
}

describe('Runbook API', () => {
  test('1. Unauthenticated GET /api/runbooks returns 401', async () => {
    const res = await request(app).get('/api/runbooks');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('2. Invalid POST /api/runbooks payload returns 400 with Zod field errors', async () => {
    const res = await request(app)
      .post('/api/runbooks')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({
        title: 'Hi',
        severity: 'P9',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);

    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toContain('title');
    expect(fields).toContain('service');
    expect(fields).toContain('severity');
    expect(fields).toContain('errorType');
    expect(fields).toContain('content');
  });

  test('3. PUT /api/runbooks/:id with updated content increments version and snapshots old content', async () => {
    const created = await createSampleRunbook(engineerToken);
    expect(created.version).toBe(1);

    const updatedRes = await request(app)
      .put(`/api/runbooks/${created._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: created.title,
        service: created.service,
        severity: created.severity,
        errorType: created.errorType,
        content: '## Step 1\nCheck PgBouncer saturation and restart workers.',
      });

    expect(updatedRes.status).toBe(200);
    expect(updatedRes.body.data.version).toBe(2);
    expect(updatedRes.body.data.previousVersions).toHaveLength(1);
    expect(updatedRes.body.data.previousVersions[0].version).toBe(1);
    expect(updatedRes.body.data.previousVersions[0].content).toBe(
      created.content
    );
  });

  test('4. PATCH /api/runbooks/:id/verify returns 403 for engineer and 200 for admin', async () => {
    const created = await createSampleRunbook(engineerToken);

    const engineerRes = await request(app)
      .patch(`/api/runbooks/${created._id}/verify`)
      .set('Authorization', `Bearer ${engineerToken}`);
    expect(engineerRes.status).toBe(403);
    expect(engineerRes.body.success).toBe(false);

    const adminRes = await request(app)
      .patch(`/api/runbooks/${created._id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data.isVerified).toBe(true);
  });

  test('5. Creating a Postmortem with a runbookId appears in GET /api/runbooks/:id linkedPostmortems', async () => {
    const created = await createSampleRunbook(engineerToken);

    const pmRes = await request(app)
      .post('/api/postmortems')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({
        title: 'Checkout Latency Incident',
        incidentDate: '2026-12-10T09:00:00.000Z',
        rootCause: 'Connection leak inside retry handler exhausted pool.',
        resolutionSummary: 'Deployed hotfix releasing client in finally block.',
        actionItems: ['Add pool exhaustion alert', 'Add lint rule for release'],
        runbookId: created._id,
      });

    expect(pmRes.status).toBe(201);

    const detailRes = await request(app)
      .get(`/api/runbooks/${created._id}`)
      .set('Authorization', `Bearer ${engineerToken}`);

    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.linkedPostmortems).toHaveLength(1);
    expect(detailRes.body.data.linkedPostmortems[0].title).toBe(
      'Checkout Latency Incident'
    );
  });

  it('6. Postmortem edit/delete is limited to the author or an admin', async () => {
    const body = {
      title: 'DB outage',
      incidentDate: '2026-01-01',
      rootCause: 'Connection pool exhausted',
      resolutionSummary: 'Raised pool limit',
    };
    const created = await request(app)
      .post('/api/postmortems')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send(body);
    const id = created.body.data._id;

    const edited = await request(app)
      .put(`/api/postmortems/${id}`)
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({ ...body, title: 'DB outage v2' });
    expect(edited.status).toBe(200);
    expect(edited.body.data.title).toBe('DB outage v2');

    const other = await User.create({
      name: 'Other',
      email: 'other.test@runbook.dev',
      passwordHash: 'x',
    });
    const otherToken = require('jsonwebtoken').sign(
      { id: other._id.toString(), name: 'Other', email: other.email, role: 'engineer' },
      process.env.JWT_SECRET
    );
    const deniedEdit = await request(app)
      .put(`/api/postmortems/${id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ ...body, title: 'Unauthorized edit' });
    expect(deniedEdit.status).toBe(403);

    const denied = await request(app)
      .delete(`/api/postmortems/${id}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(denied.status).toBe(403);

    const removed = await request(app)
      .delete(`/api/postmortems/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(removed.status).toBe(200);
  });

  test('7. Content edit clears isVerified while metadata-only edit preserves version and verification', async () => {
    const created = await createSampleRunbook(engineerToken);

    const verifiedRes = await request(app)
      .patch(`/api/runbooks/${created._id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(verifiedRes.status).toBe(200);
    expect(verifiedRes.body.data.isVerified).toBe(true);

    const metaRes = await request(app)
      .put(`/api/runbooks/${created._id}`)
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({
        title: 'Database Connection Timeout (Updated Title)',
        service: created.service,
        severity: 'P2',
        errorType: created.errorType,
        content: created.content,
      });
    expect(metaRes.status).toBe(200);
    expect(metaRes.body.data.version).toBe(1);
    expect(metaRes.body.data.isVerified).toBe(true);
    expect(metaRes.body.data.previousVersions).toHaveLength(0);

    const contentRes = await request(app)
      .put(`/api/runbooks/${created._id}`)
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({
        title: 'Database Connection Timeout (Updated Title)',
        service: created.service,
        severity: 'P2',
        errorType: created.errorType,
        content: '## Step 1\nInspect PgBouncer saturation and restart pool.',
      });
    expect(contentRes.status).toBe(200);
    expect(contentRes.body.data.version).toBe(2);
    expect(contentRes.body.data.isVerified).toBe(false);
    expect(contentRes.body.data.previousVersions).toHaveLength(1);
  });

  test('8. DELETE /api/runbooks/:id unlinks linked postmortems without deleting them', async () => {
    const created = await createSampleRunbook(engineerToken);

    const pmRes = await request(app)
      .post('/api/postmortems')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({
        title: 'Pool Exhaustion Outage',
        incidentDate: '2026-12-12T10:00:00.000Z',
        rootCause: 'Missing release call exhausted Postgres connections.',
        resolutionSummary: 'Moved release call into finally block.',
        runbookId: created._id,
      });
    expect(pmRes.status).toBe(201);
    const pmId = pmRes.body.data._id;

    const deleteRes = await request(app)
      .delete(`/api/runbooks/${created._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);

    const remainingPm = await Postmortem.findById(pmId);
    expect(remainingPm).not.toBeNull();
    expect(remainingPm.runbookId).toBeNull();
  });

  test('9. POST /api/auth/register forces engineer role when NODE_ENV=production', async () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Prod Signup',
        email: 'prod.signup.test@runbook.dev',
        password: 'password123',
        role: 'admin',
      });
      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('engineer');
    } finally {
      process.env.NODE_ENV = prevEnv;
      await User.deleteOne({ email: 'prod.signup.test@runbook.dev' });
    }
  });

  test('10. GET /api/auth/me returns 401 if the user was deleted after login', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Temp User',
      email: 'temp.deleted.test@runbook.dev',
      password: 'password123',
      role: 'engineer',
    });
    expect(regRes.status).toBe(201);
    const { token, user } = regRes.body.data;

    await User.findByIdAndDelete(user.id);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(401);
    expect(meRes.body.success).toBe(false);
  });

  test('11. Malformed ObjectId on GET /api/runbooks/:id returns 400 CastError response', async () => {
    const res = await request(app)
      .get('/api/runbooks/not-a-valid-id')
      .set('Authorization', `Bearer ${engineerToken}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Invalid resource ID');
  });

  test('12. Valid non-existent ObjectId on GET /api/runbooks/:id returns 404', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const res = await request(app)
      .get(`/api/runbooks/${missingId}`)
      .set('Authorization', `Bearer ${engineerToken}`);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Runbook not found');
  });

  test('13. Malformed JSON request body triggers entity.parse.failed 400 response', async () => {
    const res = await request(app)
      .post('/api/runbooks')
      .set('Authorization', `Bearer ${engineerToken}`)
      .set('Content-Type', 'application/json')
      .send('{invalid json');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Invalid JSON payload');
    expect(res.body.errors).toEqual([]);
  });

  test('14. Empty POST /api/runbooks payload returns 400 with all 5 required Zod field errors', async () => {
    const res = await request(app)
      .post('/api/runbooks')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(
      expect.arrayContaining(['title', 'service', 'severity', 'errorType', 'content'])
    );
  });
});
