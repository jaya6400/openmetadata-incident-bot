import { Request, Response } from 'express';
import { getIncidents } from '../models/incident.js';

export const listIncidents = (_req: Request, res: Response) => {
  res.json({ incidents: getIncidents() });
};