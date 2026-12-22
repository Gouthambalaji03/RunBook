require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Runbook = require('../models/Runbook');
const Postmortem = require('../models/Postmortem');

const DEFAULT_MONGO_URI = 'mongodb://localhost:27017/runbook';

async function seed() {
  const uri = process.env.MONGO_URI || DEFAULT_MONGO_URI;
  await connectDB(uri);

  await Promise.all([
    Postmortem.deleteMany({}),
    Runbook.deleteMany({}),
    User.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('password123', 10);

  const [admin, engineer] = await User.create([
    {
      name: 'Maya Lin',
      email: 'admin@runbook.dev',
      passwordHash,
      role: 'admin',
    },
    {
      name: 'Alex Rivera',
      email: 'engineer@runbook.dev',
      passwordHash,
      role: 'engineer',
    },
  ]);

  const paymentsV1Content = `## Symptoms
- Stripe webhook retries spiking above 5%
- Checkout endpoints returning \`504 Gateway Timeout\`

## Diagnosis
1. Inspect recent deploy latency:
   \`\`\`bash
   kubectl logs -l app=payments-api --tail=200 | grep TimeoutError
   \`\`\`
2. Check database connection pool saturation.

## Mitigation
- Roll back the latest deployment if error rate persists for > 5 minutes.
- Notify \`#inc-payments\` once p95 latency returns under 400ms.`;

  const paymentsV2Content = `## Symptoms
- Stripe webhook retries spiking above 5%
- Checkout endpoints returning \`504 Gateway Timeout\`
- Active Postgres connections pinned at \`max_connections\`

## Immediate Mitigation
1. Pause non-critical billing reconciliation workers:
   \`\`\`bash
   kubectl scale deployment/billing-reconciler --replicas=0 -n prod
   \`\`\`
2. Terminate idle-in-transaction connections older than 60s:
   \`\`\`sql
   SELECT pg_terminate_backend(pid)
   FROM pg_stat_activity
   WHERE state = 'idle in transaction'
     AND now() - query_start > interval '60 seconds';
   \`\`\`

## Root Cause Checks
- Verify \`POOL_MAX\` in \`payments-api\` config map matches the PgBouncer limit.
- Inspect recent deploy for missing \`finally { client.release(); }\` blocks.

## Recovery Verification
- Confirm checkout 5xx rate drops below **0.1%** for 10 consecutive minutes.
- Re-enable \`billing-reconciler\` gradually (\`replicas=1\` -> \`replicas=3\`).`;

  const authContent = `## Symptoms
- Spike in \`401 Unauthorized\` responses across API gateway
- Error logs reporting \`JWKSKeyNotFoundError\` or signature verification failures

## Diagnosis
1. Check current active key IDs served by the identity provider:
   \`\`\`bash
   curl -s https://auth.internal/.well-known/jwks.json | jq '.keys[].kid'
   \`\`\`
2. Compare against the cached key set on \`auth-service\` pods.

## Mitigation
- Trigger a safe JWKS cache refresh across pods:
  \`\`\`bash
  kubectl rollout restart deployment/auth-service -n prod
  \`\`\`
- Verify token refresh traffic normalizes before clearing the alert.

## Escalation
- If both old and new keys are missing from the JWKS endpoint, page Security On-Call immediately.`;

  const redisContent = `## Symptoms
- Elevated cache miss ratio (> 40%)
- Log alerts for \`OOM command not allowed when used memory > maxmemory\`

## Diagnosis
1. Inspect memory pressure and eviction counts:
   \`\`\`bash
   redis-cli -h redis-cache.internal INFO memory
   redis-cli -h redis-cache.internal INFO stats | grep evicted_keys
   \`\`\`
2. Sample key prefixes consuming the largest footprint using \`--bigkeys\`.

## Mitigation
- Flush expired or orphaned staging prefixes only after confirming TTLs.
- Temporarily raise \`maxmemory\` by 25% if cluster headroom allows.
- Open a follow-up ticket to enforce explicit TTLs on newly introduced key patterns.`;

  const ordersContent = `## Symptoms
- Background queue backlog growing steadily for > 15 minutes
- Dead-letter queue (\`orders.dlq\`) receiving \`SchemaMismatchError\` messages

## Diagnosis
1. Inspect the latest failed message payload in the DLQ:
   \`\`\`bash
   node scripts/inspect-dlq.js --limit 5
   \`\`\`
2. Confirm whether an upstream producer rolled out a new event schema version.

## Mitigation
- Hold queue replay until consumer deployment supports the new field format.
- Once patched, replay DLQ messages in small batches:
  \`\`\`bash
  node scripts/replay-dlq.js --batch-size 100 --dry-run
  \`\`\`
- Monitor worker CPU and order duplication metrics during catch-up.`;

  const [paymentsRunbook, authRunbook] = await Runbook.create([
    {
      title: 'Payments API Checkout Timeout & DB Pool Exhaustion',
      service: 'payments-api',
      severity: 'P1',
      errorType: 'DBPoolExhausted',
      content: paymentsV2Content,
      isVerified: true,
      version: 2,
      previousVersions: [
        {
          version: 1,
          content: paymentsV1Content,
          updatedBy: engineer._id,
          updatedAt: new Date('2026-11-12T10:30:00.000Z'),
        },
      ],
      createdBy: admin._id,
    },
    {
      title: 'JWKS Rotation Failure Causing 401 Spike',
      service: 'auth-service',
      severity: 'P2',
      errorType: 'JWKSKeyNotFoundError',
      content: authContent,
      isVerified: false,
      version: 1,
      previousVersions: [],
      createdBy: engineer._id,
    },
    {
      title: 'Redis Cache Eviction Storm & OOM Errors',
      service: 'redis-cache',
      severity: 'P3',
      errorType: 'RedisOOMError',
      content: redisContent,
      isVerified: false,
      version: 1,
      previousVersions: [],
      createdBy: engineer._id,
    },
    {
      title: 'Orders Worker Dead-Letter Queue Backlog',
      service: 'orders-worker',
      severity: 'P4',
      errorType: 'SchemaMismatchError',
      content: ordersContent,
      isVerified: false,
      version: 1,
      previousVersions: [],
      createdBy: admin._id,
    },
  ]);

  await Postmortem.create([
    {
      title: 'Black Friday Pre-Check Checkout Outage (42 mins)',
      incidentDate: new Date('2026-11-20T14:15:00.000Z'),
      rootCause:
        'A retry handler inside payments-api returned early before calling client.release(), leaking Postgres connections under elevated webhook traffic and exhausting the PgBouncer pool.',
      resolutionSummary:
        'Paused billing-reconciler workers to reclaim connections, terminated idle-in-transaction sessions, and hotfixed the connection release into a finally block.',
      actionItems: [
        'Add ESLint rule enforcing pool client release inside finally blocks',
        'Alert when active DB pool utilization stays above 75% for 3 minutes',
        'Run quarterly connection-pool exhaustion game day in staging',
      ],
      runbookId: paymentsRunbook._id,
      createdBy: admin._id,
    },
    {
      title: 'Unexpected 401 Wave After Scheduled Key Rotation',
      incidentDate: new Date('2026-12-03T08:40:00.000Z'),
      rootCause:
        'auth-service cached the JWKS payload for 24 hours without refetching on unknown kid headers, causing newly minted JWTs to fail verification after the rotation cutover.',
      resolutionSummary:
        'Performed a rolling restart of auth-service pods to clear stale in-memory key caches and updated the key rotation playbook to pre-publish public keys 2 hours early.',
      actionItems: [
        'Implement rate-limited JWKS cache refresh on unknown kid header',
        'Add synthetic login probe validating newly rotated tokens in CI/CD',
      ],
      runbookId: authRunbook._id,
      createdBy: engineer._id,
    },
  ]);

  // eslint-disable-next-line no-console
  console.log('Seed complete:');
  // eslint-disable-next-line no-console
  console.log('  Admin:    admin@runbook.dev / password123');
  // eslint-disable-next-line no-console
  console.log('  Engineer: engineer@runbook.dev / password123');
  // eslint-disable-next-line no-console
  console.log('  Runbooks: 4 created (1 verified, v2 with history)');
  // eslint-disable-next-line no-console
  console.log('  Postmortems: 2 created and linked');

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  // eslint-disable-next-line no-console
  console.error('Seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
