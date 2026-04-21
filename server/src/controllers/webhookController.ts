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

  // Fetch lineage
  let upstreamTables: string[] = [];
  let downstreamTables: string[] = [];
  try {
    const lineage = await getTableLineage(tableFqn);
    const tableId = lineage.entity?.id;

    upstreamTables = (lineage.upstreamEdges || []).map((e: any) => {
      const node = lineage.nodes?.find((n: any) => n.id === e.fromEntity);
      return node?.fullyQualifiedName || e.fromEntity;
    });

    downstreamTables = (lineage.downstreamEdges || [])
      .filter((e: any) => e.fromEntity === tableId)
      .map((e: any) => {
        const node = lineage.nodes?.find((n: any) => n.id === e.toEntity);
        return node?.name || e.toEntity;
      });
  } catch {
    console.warn('Lineage fetch failed — skipping lineage context');
  }

  // AI analysis
  console.log('🤖 Running Gemini AI analysis...');
  const aiAnalysis = await analyzeFailure({
    testName: entity.name,
    tableFqn,
    result,
    upstreamTables,
    downstreamTables,
  });
  console.log('✅ AI analysis complete');

  const ownerSlackId = ownerEmail ? await getSlackUserId(ownerEmail) : null;

  const slackSent = await sendSlackAlert({
    testName: entity.name,
    tableFqn,
    ownerName,
    ownerSlackId,
    status,
    result,
    downstreamCount: downstreamTables.length,
    downstreamTables,
    aiAnalysis,
  });

  addIncident({
    testName: entity.name,
    tableFqn,
    ownerName,
    status,
    result,
    slackSent: slackSent ?? false,
  });
};