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

// ─── Helper: Fetch test case + owner from OpenMetadata ───────────────────────
const getTestCaseDetails = async (fqn: string) => {
  try {
    const response = await axios.get(
      `${OPMD_BASE_URL}/api/v1/testCases/name/${encodeURIComponent(fqn)}`,
      {
        params: { fields: 'owner,testDefinition,entityLink' },
        headers: { Authorization: `Bearer ${OPMD_TOKEN}` },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching test case details:', error);
    return null;
  }
};

// ─── Helper: Look up Slack user ID by email ──────────────────────────────────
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
    console.warn(`Slack user not found for email: ${email}`);
    return null;
  } catch (error) {
    console.error('Error looking up Slack user:', error);
    return null;
  }
};

// ─── Helper: Send Block Kit alert to Slack ───────────────────────────────────
const sendSlackAlert = async (payload: {
  testName: string;
  entityLink: string;
  ownerName: string;
  ownerSlackId: string | null;
  status: string;
  result?: string;
}) => {
  const { testName, entityLink, ownerName, ownerSlackId, status, result } = payload;

  // Parse table FQN from entityLink: <#E::table::db.schema.table>
  const tableMatch = entityLink?.match(/<#E::table::([^>]+)>/);
  const tableFqn = tableMatch ? tableMatch[1] : entityLink || 'Unknown Table';

  // Build lineage URL to OpenMetadata sandbox
  const lineageUrl = `${OPMD_BASE_URL}/table/${encodeURIComponent(tableFqn)}/lineage`;

  const ownerMention = ownerSlackId
    ? `<@${ownerSlackId}>`
    : `*${ownerName}*`;

  const statusEmoji = status === 'Failed' ? '🔴' : status === 'Success' ? '🟢' : '🟡';

  const blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: `${statusEmoji} Data Quality Incident`,
        emoji: true,
      },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Test:*\n${testName}` },
        { type: 'mrkdwn', text: `*Status:*\n${status}` },
        { type: 'mrkdwn', text: `*Table:*\n\`${tableFqn}\`` },
        { type: 'mrkdwn', text: `*Owner:*\n${ownerMention}` },
      ],
    },
    result
      ? {
          type: 'section',
          text: { type: 'mrkdwn', text: `*Result:*\n${result}` },
        }
      : null,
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
          text: { type: 'plain_text', text: '📋 View Test Case', emoji: true },
          url: `${OPMD_BASE_URL}/incident-manager`,
        },
      ],
    },
    {
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `OpenMetadata Incident Bot • <!date^${Math.floor(Date.now() / 1000)}^{date_short_pretty} at {time}|Just now>`,
        },
      ],
    },
  ].filter(Boolean);

  try {
    const response = await axios.post(
      'https://slack.com/api/chat.postMessage',
      {
        channel: SLACK_CHANNEL,
        text: `${statusEmoji} DQ Incident: ${testName} — Owner: ${ownerMention}`,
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
  } catch (error) {
    console.error('Error sending Slack message:', error);
  }
};

// ─── Webhook endpoint ─────────────────────────────────────────────────────────
app.post('/api/webhook', async (req: Request, res: Response) => {
  // Respond immediately — don't make OpenMetadata wait
  res.status(200).send('Processed');

  const { entityType, eventType, entity, changeDescription } = req.body;

  if (entityType !== 'testCase' || !entity) return;

  console.log(`🔍 Processing DQ event for: ${entity.name} | Event: ${eventType}`);

  const enrichedData = await getTestCaseDetails(entity.fullyQualifiedName);
  if (!enrichedData) {
    console.warn('Could not fetch enriched data from OpenMetadata');
    return;
  }

  const ownerName =
    enrichedData.owner?.displayName ||
    enrichedData.owner?.name ||
    'Unassigned';

  const ownerEmail = enrichedData.owner?.email || null;
  const entityLink = enrichedData.entityLink;

  // Determine test result status
  const testResults = entity.testCaseResult;
  const status = testResults?.testCaseStatus || eventType || 'Unknown';
  const result = testResults?.result || null;

  console.log(`   Owner: ${ownerName} | Email: ${ownerEmail}`);
  console.log(`   Status: ${status}`);

  // Only alert on failures (remove this filter if you want all events)
  if (status !== 'Failed') {
    console.log('ℹ️  Non-failure event — skipping Slack alert');
    return;
  }

  // Look up Slack user by email
  const ownerSlackId = ownerEmail ? await getSlackUserId(ownerEmail) : null;

  // Send Slack alert
  await sendSlackAlert({
    testName: entity.name,
    entityLink,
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
  console.log(`🚀 Incident Bot Server running on http://localhost:${PORT}`);
});