import { Router } from 'express';
import { requireAuth, requireAgency } from '../middleware/authJwt.js';
import { travelCardController } from '../controllers/travelCard.controller.js';

const router = Router();

// Travel cards accessible by all staff and admin users
router.get('/', requireAuth, requireAgency, travelCardController.getTravelCards);
router.post('/', requireAuth, requireAgency, travelCardController.createTravelCard);
router.get('/:id', requireAuth, requireAgency, travelCardController.getTravelCardById);
router.delete('/:id', requireAuth, requireAgency, travelCardController.deleteTravelCard);

export default router;
