import { Request, Response } from "express";
import axios from "axios";
import { getTableDetails, getTableLineage } from "../services/openmetadata.js";
import {
  buildOwnerResponse,
  buildStatusResponse,
  buildLineageResponse,
} from "../services/slack.js";

export const handleSlashCommand = async (req: Request, res: Response) => {
  const { command, text, user_name } = req.body;
  const tableFqn = text?.trim();

  console.log(
    `\n⚡ Slash command: ${command} | arg: "${tableFqn}" | user: ${user_name}`,
  );

  if (!tableFqn) {
    res.json({
      response_type: "ephemeral",
      text: `Usage: \`${command} <table-fqn>\`\nExample: \`${command} acme_nexus_analytics.ANALYTICS.STAGING.stg_customers\``,
    });
    return;
  }

  res.json({
    response_type: "ephemeral",
    text: `🔍 Looking up \`${tableFqn}\` in OpenMetadata...`,
  });

  try {
    let payload;
    if (command === "/om-lineage") {
      const lineage = await getTableLineage(tableFqn);
      payload = buildLineageResponse(lineage, tableFqn);
    } else {
      const table = await getTableDetails(tableFqn);
      payload =
        command === "/om-owner"
          ? buildOwnerResponse(table, tableFqn)
          : buildStatusResponse(table, tableFqn);
    }
    await axios.post(req.body.response_url, payload);
  } catch (error: any) {
    console.error(
      "Slash command error:",
      error?.response?.data || error.message,
    );
    await axios.post(req.body.response_url, {
      response_type: "ephemeral",
      text: `❌ Could not find table \`${tableFqn}\`. Check the FQN and try again.`,
    });
  }
};
