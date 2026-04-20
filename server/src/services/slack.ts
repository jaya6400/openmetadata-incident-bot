import axios from "axios";

const SLACK_BOT_TOKEN = process.env.SLACK_BOT_TOKEN;
const SLACK_CHANNEL = process.env.SLACK_CHANNEL_ID;
const OPMD_BASE_URL = process.env.OPMD_URL;

export const getSlackUserId = async (email: string): Promise<string | null> => {
  try {
    const response = await axios.get(
      "https://slack.com/api/users.lookupByEmail",
      {
        params: { email },
        headers: { Authorization: `Bearer ${SLACK_BOT_TOKEN}` },
      },
    );
    if (response.data.ok) return response.data.user.id;
    console.warn(
      `Slack user not found for email: ${email} — ${response.data.error}`,
    );
    return null;
  } catch (error) {
    console.error("Error looking up Slack user:", error);
    return null;
  }
};

export const sendSlackAlert = async (payload: {
  testName: string;
  tableFqn: string;
  ownerName: string;
  ownerSlackId: string | null;
  status: string;
  result?: string | null;
  downstreamCount?: number;
  downstreamTables?: string[];
}): Promise<boolean> => {
  const {
    testName,
    tableFqn,
    ownerName,
    ownerSlackId,
    status,
    result,
    downstreamCount,
    downstreamTables,
  } = payload;
  const lineageUrl = `${OPMD_BASE_URL}/table/${encodeURIComponent(tableFqn)}/lineage`;
  const incidentUrl = `${OPMD_BASE_URL}/incident-manager`;
  const ownerMention = ownerSlackId ? `<@${ownerSlackId}>` : `*${ownerName}*`;
  const statusEmoji = status === "Failed" ? "🔴" : "🟢";
  const timestamp = Math.floor(Date.now() / 1000);

  const blocks = [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: `${statusEmoji} Data Quality Incident Detected`,
        emoji: true,
      },
    },
    {
      type: "section",
      fields: [
        { type: "mrkdwn", text: `*Test Case:*\n\`${testName}\`` },
        { type: "mrkdwn", text: `*Status:*\n${statusEmoji} ${status}` },
        { type: "mrkdwn", text: `*Table:*\n\`${tableFqn}\`` },
        { type: "mrkdwn", text: `*Owner:*\n${ownerMention}` },
      ],
    },
    ...(result
      ? [
          {
            type: "section",
            text: { type: "mrkdwn", text: `*Failure Details:*\n${result}` },
          },
        ]
      : []),
    ...(downstreamCount && downstreamCount > 0
      ? [
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `*⚠️ Impact:* ${downstreamCount} downstream table(s) affected:\n${downstreamTables?.map((t) => `• \`${t}\``).join("\n")}`,
            },
          },
        ]
      : []),
    { type: "divider" },
    {
      type: "actions",
      elements: [
        {
          type: "button",
          text: { type: "plain_text", text: "🔍 View Lineage", emoji: true },
          url: lineageUrl,
          style: "primary",
        },
        {
          type: "button",
          text: {
            type: "plain_text",
            text: "📋 Incident Manager",
            emoji: true,
          },
          url: incidentUrl,
        },
      ],
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `🤖 OpenMetadata Incident Bot • <!date^${timestamp}^{date_short_pretty} at {time}|Just now>`,
        },
      ],
    },
  ];

  const response = await axios.post(
    "https://slack.com/api/chat.postMessage",
    {
      channel: SLACK_CHANNEL,
      text: `${statusEmoji} DQ Incident: \`${testName}\` failed on \`${tableFqn}\` — Owner: ${ownerMention}`,
      blocks,
    },
    {
      headers: {
        Authorization: `Bearer ${SLACK_BOT_TOKEN}`,
        "Content-Type": "application/json",
      },
    },
  );

  if (!response.data.ok) {
    console.error("Slack API error:", response.data.error);
    return false;
  }
  console.log("✅ Slack alert sent successfully");
  return true;
};

export const buildOwnerResponse = (table: any, fqn: string) => {
  const owner = table.owners?.[0] || table.owner;
  const ownerName = owner?.displayName || owner?.name || "No owner assigned";
  const ownerType = owner?.type || "unknown";
  const description = table.description
    ? table.description
        .replace(/<[^>]*>/g, "")
        .trim()
        .slice(0, 200)
    : "No description";

  return {
    response_type: "in_channel",
    blocks: [
      {
        type: "header",
        text: { type: "plain_text", text: "👤 Table Owner Info", emoji: true },
      },
      {
        type: "section",
        fields: [
          { type: "mrkdwn", text: `*Table:*\n\`${fqn}\`` },
          { type: "mrkdwn", text: `*Owner:*\n${ownerName} _(${ownerType})_` },
        ],
      },
      {
        type: "section",
        text: { type: "mrkdwn", text: `*Description:*\n${description}` },
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: {
              type: "plain_text",
              text: "🔗 View in OpenMetadata",
              emoji: true,
            },
            url: `${OPMD_BASE_URL}/table/${encodeURIComponent(fqn)}`,
            style: "primary",
          },
        ],
      },
    ],
  };
};

export const buildStatusResponse = (table: any, fqn: string) => {
  const hasTestSuite = !!table.testSuite;
  const tags = table.tags?.map((t: any) => t.tagFQN).join(", ") || "None";

  return {
    response_type: "in_channel",
    blocks: [
      {
        type: "header",
        text: { type: "plain_text", text: "🔍 Table DQ Status", emoji: true },
      },
      {
        type: "section",
        fields: [
          { type: "mrkdwn", text: `*Table:*\n\`${fqn}\`` },
          {
            type: "mrkdwn",
            text: `*Test Suite:*\n${hasTestSuite ? "✅ Configured" : "❌ Not configured"}`,
          },
          { type: "mrkdwn", text: `*Tags:*\n${tags}` },
          {
            type: "mrkdwn",
            text: `*Service Type:*\n${table.serviceType || "Unknown"}`,
          },
        ],
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: {
              type: "plain_text",
              text: "📊 View DQ Results",
              emoji: true,
            },
            url: `${OPMD_BASE_URL}/table/${encodeURIComponent(fqn)}/data-quality`,
            style: "primary",
          },
          {
            type: "button",
            text: { type: "plain_text", text: "🔗 View Lineage", emoji: true },
            url: `${OPMD_BASE_URL}/table/${encodeURIComponent(fqn)}/lineage`,
          },
        ],
      },
    ],
  };
};

export const buildLineageResponse = (lineage: any, fqn: string) => {
  const upstream =
    lineage.upstreamEdges?.map((e: any) => {
      const node = lineage.nodes?.find((n: any) => n.id === e.fromEntity);
      return node?.fullyQualifiedName || e.fromEntity;
    }) || [];

  const downstream =
    lineage.downstreamEdges
      ?.filter((e: any) => e.fromEntity === lineage.entity?.id)
      .map((e: any) => {
        const node = lineage.nodes?.find((n: any) => n.id === e.toEntity);
        return node?.fullyQualifiedName || e.toEntity;
      }) || [];

  const upstreamText = upstream.length
    ? upstream.map((t: string) => `• \`${t}\``).join("\n")
    : "None found";

  const downstreamText = downstream.length
    ? downstream.map((t: string) => `• \`${t}\``).join("\n")
    : "None found";

  return {
    response_type: "in_channel",
    blocks: [
      {
        type: "header",
        text: { type: "plain_text", text: "🔗 Table Lineage", emoji: true },
      },
      {
        type: "section",
        text: { type: "mrkdwn", text: `*Table:* \`${fqn}\`` },
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*⬆️ Upstream (${upstream.length}):*\n${upstreamText}`,
          },
          {
            type: "mrkdwn",
            text: `*⬇️ Downstream (${downstream.length}):*\n${downstreamText}`,
          },
        ],
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: {
              type: "plain_text",
              text: "🔗 View Full Lineage",
              emoji: true,
            },
            url: `${OPMD_BASE_URL}/table/${encodeURIComponent(fqn)}/lineage`,
            style: "primary",
          },
        ],
      },
    ],
  };
};
