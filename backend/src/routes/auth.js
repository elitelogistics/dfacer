import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.get('/me', requireAuth, (req, res) => {
  res.json({
    authenticated: true,
    user: req.authUser
  });
});

export default router;
