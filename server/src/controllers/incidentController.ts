import { Request, Response } from 'express';
import axios from 'axios';
import { getIncidents as getStoredIncidents } from '../models/incident.js';

// GET /api/incidents — returns in-memory incidents stored from webhooks
export const listIncidents = (_req: Request, res: Response) => {
  res.json({ incidents: getStoredIncidents() });
};

// GET /api/om-incidents — proxies OpenMetadata Incident Manager API
export const getOMIncidents = async (_req: Request, res: Response) => {
  const OPMD_URL       = process.env.OPMD_URL;
  const OPMD_JWT_TOKEN = process.env.OPMD_JWT_TOKEN;

  if (!OPMD_URL || !OPMD_JWT_TOKEN) {
    return res.status(500).json({ error: 'OPMD_URL or OPMD_JWT_TOKEN not set' });
  }

  try {
    const response = await axios.get(
      `${OPMD_URL}/api/v1/dataQuality/testCases/testCaseIncidentStatus`,
      {
        headers: {
          Authorization: `Bearer ${OPMD_JWT_TOKEN}`,
          'Content-Type': 'application/json',
        },
        params: { limit: 25 },
        timeout: 8000,
      }
    );

    const omData = response.data?.data || [];

    const mapped = omData.map((item: any) => {
      const fqn: string = item.testCaseFQN || '';
      const tableFQN = fqn.split('.').slice(0, -1).join('.');
      const testName = fqn.split('.').pop() || fqn;
      const isPassed = item.testCaseResolutionStatusType === 'Resolved';
      const timestamp = item.updatedAt || item.timestamp || new Date().toISOString();

      return {
        id:           item.id || `om-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        testName,
        tableFQN,
        result:       isPassed
          ? `[OM] ${item.severity || 'Info'} test result is resolved/passed for ${fqn}`
          : `[OM] ${item.severity || 'Unknown'} test incident is still active for ${fqn}`,
        ownerName:    item.assignee?.name || process.env.OWNER_EMAIL || 'Unassigned',
        status:       isPassed ? 'Passed' : 'Failed',
        slackSent:    false,
        timestamp,
        source:       'openmetadata-pull',
      };
    });

    return res.json({ incidents: mapped, total: mapped.length });
  } catch (error: any) {
    const status = error?.response?.status;
    const detail = error?.message;
    console.error('[getOMIncidents] Error:', status, detail);

    if (status === 404) {
      return res.json({ incidents: [], total: 0 });
    }

    return res.status(500).json({ error: 'Failed to fetch from OpenMetadata', detail });
  }
};

// GET /api/lineage — fetches lineage from OM for each unique tableFQN in incidents
export const getLineage = async (_req: Request, res: Response) => {
  const OPMD_URL       = process.env.OPMD_URL;
  const OPMD_JWT_TOKEN = process.env.OPMD_JWT_TOKEN;

  const incidents  = getStoredIncidents();
  const uniqueFQNs = [...new Set(incidents.map((i: any) => i.tableFqn).filter(Boolean))] as string[];

  if (!OPMD_URL || !OPMD_JWT_TOKEN || uniqueFQNs.length === 0) {
    return res.json({ lineage: [] });
  }

  const results = await Promise.allSettled(
    uniqueFQNs.map(async (fqn: string) => {
      try {
        const r = await axios.get(
          `${OPMD_URL}/api/v1/lineage/table/name/${encodeURIComponent(fqn)}`,
          {
            headers: { Authorization: `Bearer ${OPMD_JWT_TOKEN}` },
            params:  { upstreamDepth: 1, downstreamDepth: 1 },
            timeout: 6000,
          }
        );
        const data = r.data;
        return {
          entity: {
            id:   data.entity?.id   || fqn,
            name: data.entity?.name || fqn.split('.').pop(),
            fqn,
            type: data.entity?.type || 'table',
          },
          nodes: (data.nodes || []).map((n: any) => ({
            id:   n.id,
            name: n.name || n.fullyQualifiedName?.split('.').pop(),
            fqn:  n.fullyQualifiedName,
            type: n.type,
          })),
          edges: (data.edges || []).map((e: any) => ({
            fromEntity: e.fromEntity?.id || e.fromEntity,
            toEntity:   e.toEntity?.id   || e.toEntity,
          })),
        };
      } catch {
        return null;
      }
    })
  );

  const lineage = results
    .filter(r => r.status === 'fulfilled' && r.value !== null)
    .map(r => (r as PromiseFulfilledResult<any>).value);

  return res.json({ lineage });
};

// GET /api/owners — derives owners from in-memory incidents
export const getOwners = (_req: Request, res: Response) => {
  const incidents = getStoredIncidents();
  const ownerMap  = new Map<string, any>();

  incidents.forEach((inc: any) => {
    const key = inc.ownerName || inc.owner || 'Unknown';
    if (!ownerMap.has(key)) {
      ownerMap.set(key, {
        id:            key,
        name:          key,
        email:         inc.ownerEmail || `${key.toLowerCase().replace(/\s+/g, '.')}@company.com`,
        type:          'user',
        tableFqn:      inc.tableFqn || '',
        incidentCount: 0,
      });
    }
    ownerMap.get(key).incidentCount += 1;
  });

  const owners = Array.from(ownerMap.values())
    .sort((a, b) => b.incidentCount - a.incidentCount);

  return res.json({ owners });
};
