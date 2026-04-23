import { Request, Response } from 'express';
import axios from 'axios';
import { getIncidents as getStoredIncidents } from '../models/incident.js';

// GET /api/incidents — returns in-memory incidents stored from webhooks
export const listIncidents = (_req: Request, res: Response) => {
  res.json({ incidents: getStoredIncidents() });
};

// GET /api/om-incidents — proxies OpenMetadata Incident Manager API
export const getOMIncidents = async (req: Request, res: Response) => {
  const OPMD_URL = process.env.OPMD_URL;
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

      return {
        id: item.id || `om-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        testCaseName: testName,
        tableFQN,
        message: `[OM] ${item.severity || 'Unknown'} — ${fqn}`,
        owner: item.assignee?.name || process.env.OWNER_EMAIL || 'unassigned',
        status: item.testCaseResolutionStatusType === 'Resolved' ? 'Passed' : 'Failed',
        slackSent: false,
        timestamp: item.updatedAt || Date.now(),
        source: 'openmetadata-pull',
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