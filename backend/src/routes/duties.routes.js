import { Router } from 'express';
import { requireAuth, requireRole, requireAgency } from '../middleware/authJwt.js';
import { dutyController } from '../controllers/duty.controller.js';

const router = Router();

// Constant duties & goals endpoints
router.get('/constant-tasks', requireAuth, requireAgency, dutyController.getConstantDuties);
router.put('/constant-tasks', requireAuth, requireRole(['admin']), dutyController.updateConstantDuties);
router.post('/today-goals', requireAuth, requireRole(['admin']), dutyController.addGoalToTodayDuty);

// Productivity & task completion analytics by month and year
router.get('/analytics', requireAuth, requireAgency, dutyController.getDutyAnalytics);

// Staff duty dashboard endpoints
router.get('/my-duties', requireAuth, requireAgency, dutyController.getMyDuties);
router.patch('/assignments/:id/complete', requireAuth, requireAgency, dutyController.completeDutyAssignment);
router.patch('/assignments/:id/notes', requireAuth, requireAgency, dutyController.updateDutyAssignmentNotes);
router.patch('/assignments/:id/checklist', requireAuth, requireAgency, dutyController.updateDutyChecklist);

// Admin-only duty management routes
router.get('/', requireAuth, requireRole(['admin']), dutyController.getDuties);
router.post('/', requireAuth, requireRole(['admin']), dutyController.createDuty);
router.delete('/:id', requireAuth, requireRole(['admin']), dutyController.deleteDuty);
router.post('/send-daily-briefing', requireAuth, requireRole(['admin']), dutyController.triggerDailyBriefing);

export default router;
