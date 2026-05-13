import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth';
import { eventService } from '../services/event.service';
import { eventStore } from '../models/event.model';

const router = Router();

router.use(authMiddleware);

router.post('/access', async (req: Request, res: Response) => {
  const { addinId } = req.body;

  if (!addinId) {
    res.status(400).json({
      success: false,
      error: { message: 'addinId is required', code: 'VALIDATION_ERROR' },
    });
    return;
  }

  const userId = req.user!.sub;
  const event = await eventService.logAccess(userId, addinId);

  res.status(201).json({
    success: true,
    data: event,
  });
});

router.post('/execute', async (req: Request, res: Response) => {
  const { addinId, metadata } = req.body;

  if (!addinId) {
    res.status(400).json({
      success: false,
      error: { message: 'addinId is required', code: 'VALIDATION_ERROR' },
    });
    return;
  }

  const userId = req.user!.sub;
  const event = await eventService.logExecution(userId, addinId, metadata || {});

  res.status(201).json({
    success: true,
    data: event,
  });
});

router.post('/stop', async (req: Request, res: Response) => {
  const { addinId } = req.body;

  if (!addinId) {
    res.status(400).json({
      success: false,
      error: { message: 'addinId is required', code: 'VALIDATION_ERROR' },
    });
    return;
  }

  const userId = req.user!.sub;
  const event = await eventService.logStop(userId, addinId);

  res.status(201).json({
    success: true,
    data: event,
  });
});

router.post('/error', async (req: Request, res: Response) => {
  const { addinId, error } = req.body;

  if (!addinId || !error) {
    res.status(400).json({
      success: false,
      error: { message: 'addinId and error are required', code: 'VALIDATION_ERROR' },
    });
    return;
  }

  const userId = req.user!.sub;
  const event = await eventService.logError(userId, addinId, error);

  res.status(201).json({
    success: true,
    data: event,
  });
});

router.get('/history', (req: Request, res: Response) => {
  const { userId, addinId, from, to, limit, offset, eventType } = req.query;

  const options = {
    from: from as string | undefined,
    to: to as string | undefined,
    limit: limit ? parseInt(limit as string, 10) : 50,
    offset: offset ? parseInt(offset as string, 10) : 0,
    eventType: eventType as string | undefined,
  };

  let events;
  if (userId && addinId) {
    events = eventStore.findByUserAndAddin(userId as string, addinId as string, options);
  } else if (userId) {
    events = eventStore.findByUser(userId as string, options);
  } else if (addinId) {
    events = eventStore.findByAddin(addinId as string, options);
  } else {
    events = eventStore.findAll(options);
  }

  res.status(200).json({
    success: true,
    data: events,
  });
});

export default router;
