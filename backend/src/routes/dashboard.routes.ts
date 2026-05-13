import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth';
import { eventStore } from '../models/event.model';
import { addinStore } from '../models/addin.model';

const router = Router();

router.use(authMiddleware);

router.get('/stats', (req: Request, res: Response) => {
  const totalUsers = eventStore.getUniqueUserIds().length;
  const activeAddins = addinStore.findAll().filter((a) => a.isActive).length;
  const eventsToday = eventStore.getEventsToday().length;
  const topAddins = eventStore.getTopAddins(5);

  res.status(200).json({
    success: true,
    data: {
      totalUsers,
      activeAddins,
      eventsToday,
      topAddins,
    },
  });
});

router.get('/active-sessions', (req: Request, res: Response) => {
  const sessions = eventStore.getActiveSessions();

  res.status(200).json({
    success: true,
    data: sessions,
  });
});

router.get('/recent-events', (req: Request, res: Response) => {
  const events = eventStore.getRecentEvents(50);

  res.status(200).json({
    success: true,
    data: events,
  });
});

export default router;
