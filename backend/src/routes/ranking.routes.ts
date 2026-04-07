import { Router } from 'express';
import * as rankingController from '../controllers/ranking.controller';

const router = Router();

// Notice: admin action not protected for this testing environment, 
// normally we'd add `authenticate, authorizeRoles('ADMIN')`
router.post('/calculate', rankingController.calculateRankings);
router.get('/:category/:year/:month', rankingController.getRankingHistory);
router.get('/:category', rankingController.getCurrentMonthRankings);

export default router;
