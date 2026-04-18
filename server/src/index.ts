import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import axios from 'axios';
import 'dotenv/config';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const OPMD_BASE_URL = process.env.OPMD_URL;
const OPMD_TOKEN = process.env.OPMD_JWT_TOKEN;
const SLACK_BOT_TOKEN = process.env.SLACK_BOT_TOKEN;
const SLACK_CHANNEL = process.env.SLACK_CHANNEL_ID;
const OWNER_EMAIL = process.env.OWNER_EMAIL;

// ─── In-memory incident store (last 50) ──────────────────────────────────────
interface Incident {
  id: string;
  testName: string;
  tableFqn: string;
  ownerName: string;
  status: string;
  result: string | null;
  timestamp: string;
  slackSent: boolean;
}

const incidents: Incident[] = [];

const addIncident = (incident: Omit<Incident, 'id' | 'timestamp'>) => {
  incidents.unshift({
    ...incident,
    id: Math.random().toString(36).slice(2),
    timestamp: new Date().toISOString(),
  });
  if (incidents.length > 50) incidents.pop();
};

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
      entityLink: `<#E::table::${testCaseFqn.split('.').slice(0, -1).join('.')}> `,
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
    if (response.data.ok) return response.data.user.id;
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
  result?: string | null;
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
      ? [{ type: 'section', text: { type: 'mrkdwn', text: `*Failure Details:*\n${result}` } }]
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
    return false;
  }
  console.log('✅ Slack alert sent successfully');
  return true;
};

// ─── Helper: Fetch table details (for slash commands) ─────────────────────────
const getTableDetails = async (tableFqn: string) => {
  const response = await axios.get(
    `${OPMD_BASE_URL}/api/v1/tables/name/${tableFqn}`,
    {
      params: { fields: 'owners,tags,description,testSuite' },
      headers: { Authorization: `Bearer ${OPMD_TOKEN}` },
    }
  );
  return response.data;
};

// ─── Helper: /om-owner Block Kit response ────────────────────────────────────
const buildOwnerResponse = (table: any, fqn: string) => {
  const owner = table.owners?.[0] || table.owner;
  const ownerName = owner?.displayName || owner?.name || 'No owner assigned';
  const ownerType = owner?.type || 'unknown';
  const description = table.description
    ? table.description.replace(/<[^>]*>/g, '').trim().slice(0, 200)
    : 'No description';

  return {
    response_type: 'in_channel',
    blocks: [
      {
        type: 'header',
        text: { type: 'plain_text', text: '👤 Table Owner Info', emoji: true },
      },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*Table:*\n\`${fqn}\`` },
          { type: 'mrkdwn', text: `*Owner:*\n${ownerName} _(${ownerType})_` },
        ],
      },
      {
        type: 'section',
        text: { type: 'mrkdwn', text: `*Description:*\n${description}` },
      },
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: { type: 'plain_text', text: '🔗 View in OpenMetadata', emoji: true },
            url: `${OPMD_BASE_URL}/table/${encodeURIComponent(fqn)}`,
            style: 'primary',
          },
        ],
      },
    ],
  };
};

// ─── Helper: /om-status Block Kit response ────────────────────────────────────
const buildStatusResponse = (table: any, fqn: string) => {
  const hasTestSuite = !!table.testSuite;
  const tags = table.tags?.map((t: any) => t.tagFQN).join(', ') || 'None';

  return {
    response_type: 'in_channel',
    blocks: [
      {
        type: 'header',
        text: { type: 'plain_text', text: '🔍 Table DQ Status', emoji: true },
      },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*Table:*\n\`${fqn}\`` },
          {
            type: 'mrkdwn',
            text: `*Test Suite:*\n${hasTestSuite ? '✅ Configured' : '❌ Not configured'}`,
          },
          { type: 'mrkdwn', text: `*Tags:*\n${tags}` },
          { type: 'mrkdwn', text: `*Service Type:*\n${table.serviceType || 'Unknown'}` },
        ],
      },
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: { type: 'plain_text', text: '📊 View DQ Results', emoji: true },
            url: `${OPMD_BASE_URL}/table/${encodeURIComponent(fqn)}/data-quality`,
            style: 'primary',
          },
          {
            type: 'button',
            text: { type: 'plain_text', text: '🔗 View Lineage', emoji: true },
            url: `${OPMD_BASE_URL}/table/${encodeURIComponent(fqn)}/lineage`,
          },
        ],
      },
    ],
  };
};

// ─── Slash commands endpoint ──────────────────────────────────────────────────
app.post('/api/slack/commands', async (req: Request, res: Response) => {
  const { command, text, user_name } = req.body;
  const tableFqn = text?.trim();

  console.log(`\n⚡ Slash command: ${command} | arg: "${tableFqn}" | user: ${user_name}`);

  if (!tableFqn) {
    res.json({
      response_type: 'ephemeral',
      text: `Usage: \`${command} <table-fully-qualified-name>\`\nExample: \`${command} acme_nexus_analytics.ANALYTICS.STAGING.stg_customers\``,
    });
    return;
  }

  // Acknowledge immediately — Slack requires response within 3 seconds
  res.json({
    response_type: 'ephemeral',
    text: `🔍 Looking up \`${tableFqn}\` in OpenMetadata...`,
  });

  // Fetch and respond via response_url
  try {
    const table = await getTableDetails(tableFqn);
    const payload =
      command === '/om-owner'
        ? buildOwnerResponse(table, tableFqn)
        : buildStatusResponse(table, tableFqn);
    await axios.post(req.body.response_url, payload);
  } catch (error: any) {
    console.error('Slash command error:', error?.response?.data || error.message);
    await axios.post(req.body.response_url, {
      response_type: 'ephemeral',
      text: `❌ Could not find table \`${tableFqn}\` in OpenMetadata. Check the FQN and try again.`,
    });
  }
});

// ─── Webhook endpoint ─────────────────────────────────────────────────────────
app.post('/api/webhook', async (req: Request, res: Response) => {
  res.status(200).send('Processed');

  const { entityType, entity } = req.body;
  if (entityType !== 'testCase' || !entity) return;

  const fqn = entity.fullyQualifiedName;
  console.log(`\n🔍 Processing DQ event for: ${entity.name}`);

  const data = await getTestCaseDetails(fqn);
  const ownerName = data.owner?.displayName || data.owner?.name || 'Unassigned';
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

  const slackSent = await sendSlackAlert({
    testName: entity.name,
    tableFqn,
    ownerName,
    ownerSlackId,
    status,
    result,
  });

  addIncident({
    testName: entity.name,
    tableFqn,
    ownerName,
    status,
    result,
    slackSent: slackSent ?? false,
  });
});

// ─── Incidents API (for React dashboard) ─────────────────────────────────────
app.get('/api/incidents', (_req, res) => {
  res.json({ incidents });
});

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'openmetadata-incident-bot' });
});

app.listen(PORT, () => {
  console.log(`🚀 Incident Bot running on http://localhost:${PORT}`);
});