import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import axios from 'axios';
import 'dotenv/config';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());

const OPMD_BASE_URL = process.env.OPMD_URL;
const OPMD_TOKEN = process.env.OPMD_JWT_TOKEN;
const SLACK_BOT_TOKEN = process.env.SLACK_BOT_TOKEN;
const SLACK_CHANNEL = process.env.SLACK_CHANNEL_ID;
const OWNER_EMAIL = process.env.OWNER_EMAIL;

// ─── Helper: Fetch owner from Tables API ─────────────────────────────────────
const getOwnerFromTable = async (testCaseFqn: string) => {
  const parts = testCaseFqn.split('.');
  const tableFqn = parts.slice(0, -1).join('.');

  try {
    const response = await axios.get(
      `${OPMD_BASE_URL}/api/v1/tables/name/${tableFqn}`,
      {
        params: { fields: 'owners' },
        headers: { Authorization: `Bearer ${OPMD_TOKEN}` },
      }
    );

    const table = response.data;
    const owner = table.owners?.[0] || table.owner || null;

    console.log(`   Table API response — owner: ${JSON.stringify(owner)}`);

    return {
      owner: owner || {
        displayName: 'Data Owner',
        name: 'dataowner',
        email: OWNER_EMAIL || null,
      },
      entityLink: `<#E::table::${tableFqn}>`,
      tableFqn,
    };
  } catch (error) {
    console.warn('Tables API failed — using mock owner');
    return {
      owner: {
        displayName: 'Data Owner',
        name: 'dataowner',
        email: OWNER_EMAIL || null,
      },
      entityLink: `<#E::table::${tableFqn}>`,
      tableFqn,
    };
  }
};

// ─── Helper: Get enriched test case data ─────────────────────────────────────
const getTestCaseDetails = async (fqn: string) => {
  try {
    const response = await axios.get(
      `${OPMD_BASE_URL}/api/v1/testCases/name/${fqn}`,
      {
        params: { fields: 'owner,testDefinition,entityLink' },
        headers: { Authorization: `Bearer ${OPMD_TOKEN}` },
      }
    );
    return response.data;
  } catch {
    console.warn('testCases API unavailable — falling back to tables API');
    return await getOwnerFromTable(fqn);
  }
};

// ─── Helper: Look up Slack user ID by email ───────────────────────────────────
const getSlackUserId = async (email: string): Promise<string | null> => {
  try {
    const response = await axios.get(
      'https://slack.com/api/users.lookupByEmail',
      {
        params: { email },
        headers: { Authorization: `Bearer ${SLACK_BOT_TOKEN}` },
      }
    );
    if (response.data.ok) {
      return response.data.user.id;
    }
    console.warn(`Slack user not found for email: ${email} — ${response.data.error}`);
    return null;
  } catch (error) {
    console.error('Error looking up Slack user:', error);
    return null;
  }
};

// ─── Helper: Send Block Kit alert to Slack ────────────────────────────────────
const sendSlackAlert = async (payload: {
  testName: string;
  tableFqn: string;
  ownerName: string;
  ownerSlackId: string | null;
  status: string;
  result?: string;
}) => {
  const { testName, tableFqn, ownerName, ownerSlackId, status, result } = payload;

  const lineageUrl = `${OPMD_BASE_URL}/table/${encodeURIComponent(tableFqn)}/lineage`;
  const incidentUrl = `${OPMD_BASE_URL}/incident-manager`;
  const ownerMention = ownerSlackId ? `<@${ownerSlackId}>` : `*${ownerName}*`;
  const statusEmoji = status === 'Failed' ? '🔴' : '🟢';
  const timestamp = Math.floor(Date.now() / 1000);

  const blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: `${statusEmoji} Data Quality Incident Detected`,
        emoji: true,
      },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Test Case:*\n\`${testName}\`` },
        { type: 'mrkdwn', text: `*Status:*\n${statusEmoji} ${status}` },
        { type: 'mrkdwn', text: `*Table:*\n\`${tableFqn}\`` },
        { type: 'mrkdwn', text: `*Owner:*\n${ownerMention}` },
      ],
    },
    ...(result
      ? [{
          type: 'section',
          text: { type: 'mrkdwn', text: `*Failure Details:*\n${result}` },
        }]
      : []),
    { type: 'divider' },
    {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: { type: 'plain_text', text: '🔍 View Lineage', emoji: true },
          url: lineageUrl,
          style: 'primary',
        },
        {
          type: 'button',
          text: { type: 'plain_text', text: '📋 Incident Manager', emoji: true },
          url: incidentUrl,
        },
      ],
    },
    {
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `🤖 OpenMetadata Incident Bot • <!date^${timestamp}^{date_short_pretty} at {time}|Just now>`,
        },
      ],
    },
  ];

  const response = await axios.post(
    'https://slack.com/api/chat.postMessage',
    {
      channel: SLACK_CHANNEL,
      text: `${statusEmoji} DQ Incident: \`${testName}\` failed on \`${tableFqn}\` — Owner: ${ownerMention}`,
      blocks,
    },
    {
      headers: {
        Authorization: `Bearer ${SLACK_BOT_TOKEN}`,
        'Content-Type': 'application/json',
      },
    }
  );

  if (!response.data.ok) {
    console.error('Slack API error:', response.data.error);
  } else {
    console.log('✅ Slack alert sent successfully');
  }
};

// ─── Webhook endpoint ─────────────────────────────────────────────────────────
app.post('/api/webhook', async (req: Request, res: Response) => {
  res.status(200).send('Processed');

  const { entityType, entity } = req.body;

  if (entityType !== 'testCase' || !entity) return;

  const fqn = entity.fullyQualifiedName;
  console.log(`\n🔍 Processing DQ event for: ${entity.name}`);

  const data = await getTestCaseDetails(fqn);

  const ownerName =
    data.owner?.displayName ||
    data.owner?.name ||
    'Unassigned';

  const ownerEmail = data.owner?.email || null;
  const tableFqn = data.tableFqn || fqn.split('.').slice(0, -1).join('.');

  const status = entity.testCaseResult?.testCaseStatus || 'Failed';
  const result = entity.testCaseResult?.result || null;

  console.log(`   Owner: ${ownerName} | Email: ${ownerEmail}`);
  console.log(`   Status: ${status}`);

  if (status !== 'Failed') {
    console.log('ℹ️  Non-failure — skipping alert');
    return;
  }

  const ownerSlackId = ownerEmail ? await getSlackUserId(ownerEmail) : null;

  await sendSlackAlert({
    testName: entity.name,
    tableFqn,
    ownerName,
    ownerSlackId,
    status,
    result,
  });
});

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'openmetadata-incident-bot' });
});

app.listen(PORT, () => {
  console.log(`🚀 Incident Bot running on http://localhost:${PORT}`);
});