import { Router } from 'express';
import { handleWebhook } from '../controllers/webhookController.js';
import { handleSlashCommand } from '../controllers/slashController.js';
import { listIncidents } from '../controllers/incidentController.js';
import { getOMIncidents } from '../controllers/incidentController';

const router = Router();

router.post('/api/webhook', handleWebhook);
router.post('/api/slack/commands', handleSlashCommand);
router.get('/api/incidents', listIncidents);
router.get('/om-incidents', getOMIncidents);

export default router;