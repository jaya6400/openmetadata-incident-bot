import { Request, Response } from 'express';
import axios from 'axios';
 
// Import your existing in-memory store from wherever it lives, e.g.:
// import { incidentStore } from '../models/incident';
 
export const getOMIncidents = async (req: Request, res: Response) => {
  const OPMD_URL = process.env.OPMD_URL;
  const OPMD_JWT_TOKEN = process.env.OPMD_JWT_TOKEN;
 
  if (!OPMD_URL || !OPMD_JWT_TOKEN) {
    return res.status(500).json({ error: 'OPMD_URL or OPMD_JWT_TOKEN not set' });
  }
 
  try {
    // OpenMetadata Test Case Incident Manager API
    // GET /api/v1/dataQuality/testCases/testCaseIncidentStatus
    // Returns open incidents tracked by the Incident Manager
    const response = await axios.get(
      `${OPMD_URL}/api/v1/dataQuality/testCases/testCaseIncidentStatus`,
      {
        headers: {
          Authorization: `Bearer ${OPMD_JWT_TOKEN}`,
          'Content-Type': 'application/json',
        },
        params: {
          limit: 25,
          // Optionally filter by stateId:
          // 0 = Acknowledged, 1 = Assigned, 2 = Resolved, 3 = New
          // Leave out to get all
        },
        timeout: 8000,
      }
    );
 
    const omData = response.data?.data || [];
 
    // Map OM incident format → your internal Incident type
    const mapped = omData.map((item: any) => {
      const fqn: string = item.testCaseFQN || '';
      // tableFQN = everything before the last dot segment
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
 
    // Optionally merge into your in-memory store (dedup by id):
    // mapped.forEach((inc: any) => {
    //   if (!incidentStore.find((s: any) => s.id === inc.id)) {
    //     incidentStore.unshift(inc);
    //   }
    // });
 
    return res.json({ incidents: mapped, total: mapped.length });
  } catch (error: any) {
    const status = error?.response?.status;
    const detail = error?.message;
    console.error('[getOMIncidents] Error:', status, detail);
 
    // If OM returns 404 (testCases API sometimes does on sandbox),
    // return empty gracefully instead of crashing
    if (status === 404) {
      return res.json({ incidents: [], total: 0 });
    }
 
    return res.status(500).json({ error: 'Failed to fetch from OpenMetadata', detail });
  }