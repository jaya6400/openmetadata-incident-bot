import { Request, Response } from 'express';
import { getTestCaseDetails, getTableLineage } from '../services/openmetadata.js';
import { getSlackUserId, sendSlackAlert } from '../services/slack.js';
import { addIncident } from '../models/incident.js';
import { analyzeFailure } from '../services/gemini.js';

export const handleWebhook = async (req: Request, res: Response) => {
  res.status(200).send('Processed');

  const { entityType, entity } = req.body;
  if (entityType !== 'testCase' || !entity) return;

  const fqn = entity.fullyQualifiedName;
  console.log(`\nProcessing DQ event for: ${entity.name}`);

  const data = await getTestCaseDetails(fqn);
  const ownerName = data.owner?.displayName || data.owner?.name || 'Unassigned';
  const ownerEmail = data.owner?.email || null;
  const tableFqn = entity.entityFQN || data.tableFqn || fqn.split('.').slice(0, -1).join('.');
  const rawStatus = entity.testCaseResult?.testCaseStatus || 'Failed';
  const status = rawStatus === 'Success' ? 'Passed' : rawStatus;
  const result = entity.testCaseResult?.result || null;

  console.log(`   Owner: ${ownerName} | Email: ${ownerEmail}`);
  console.log(`   Status: ${status}`);

  let slackSent = false;

  if (status === 'Failed') {
    let upstreamTables: string[] = [];
    let downstreamTables: string[] = [];

    try {
      const lineage = await getTableLineage(tableFqn);
      const tableId = lineage.entity?.id;

      upstreamTables = (lineage.upstreamEdges || []).map((edge: any) => {
        const node = lineage.nodes?.find((lineageNode: any) => lineageNode.id === edge.fromEntity);
        return node?.fullyQualifiedName || edge.fromEntity;
      });

      downstreamTables = (lineage.downstreamEdges || [])
        .filter((edge: any) => edge.fromEntity === tableId)
        .map((edge: any) => {
          const node = lineage.nodes?.find((lineageNode: any) => lineageNode.id === edge.toEntity);
          return node?.name || edge.toEntity;
        });
    } catch {
      console.warn('Lineage fetch failed; skipping lineage context');
    }

    console.log('Running Gemini AI analysis...');
    const aiAnalysis = await analyzeFailure({
      testName: entity.name,
      tableFqn,
      result,
      upstreamTables,
      downstreamTables,
    });
    console.log('AI analysis complete');

    const ownerSlackId = ownerEmail ? await getSlackUserId(ownerEmail) : null;

    slackSent =
      (await sendSlackAlert({
        testName: entity.name,
        tableFqn,
        ownerName,
        ownerSlackId,
        status,
        result,
        downstreamCount: downstreamTables.length,
        downstreamTables,
        aiAnalysis,
      })) ?? false;
  } else {
    console.log('Non-failure test result received; storing it without Slack escalation');
  }

  addIncident({
    testName: entity.name,
    tableFqn,
    ownerName,
    status,
    result,
    slackSent,
  });
};
