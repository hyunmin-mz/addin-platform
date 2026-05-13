import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth';
import { addinStore } from '../models/addin.model';

const router = Router();

function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

router.use(authMiddleware);

router.get('/', (req: Request, res: Response) => {
  const addins = addinStore.findAll();
  res.status(200).json({
    success: true,
    data: addins,
  });
});

router.get('/:id', (req: Request<{ id: string }>, res: Response) => {
  const addin = addinStore.findById(req.params.id);
  if (!addin) {
    res.status(404).json({
      success: false,
      error: { message: 'Addin not found', code: 'NOT_FOUND' },
    });
    return;
  }
  res.status(200).json({
    success: true,
    data: addin,
  });
});

router.post('/', (req: Request, res: Response) => {
  const { name, version, description, publisher, downloadUrl } = req.body;

  if (!name || !version || !publisher) {
    res.status(400).json({
      success: false,
      error: { message: 'Name, version, and publisher are required', code: 'VALIDATION_ERROR' },
    });
    return;
  }

  if (downloadUrl && !isValidUrl(downloadUrl)) {
    res.status(400).json({
      success: false,
      error: { message: 'downloadUrl must be a valid http or https URL', code: 'VALIDATION_ERROR' },
    });
    return;
  }

  const addin = addinStore.create({
    name,
    version,
    description: description || '',
    publisher,
    downloadUrl: downloadUrl || '',
  });

  res.status(201).json({
    success: true,
    data: addin,
  });
});

router.put('/:id', (req: Request<{ id: string }>, res: Response) => {
  const addin = addinStore.findById(req.params.id);
  if (!addin) {
    res.status(404).json({
      success: false,
      error: { message: 'Addin not found', code: 'NOT_FOUND' },
    });
    return;
  }

  if (req.body.downloadUrl && !isValidUrl(req.body.downloadUrl)) {
    res.status(400).json({
      success: false,
      error: { message: 'downloadUrl must be a valid http or https URL', code: 'VALIDATION_ERROR' },
    });
    return;
  }

  const updated = addinStore.update(req.params.id, req.body);
  res.status(200).json({
    success: true,
    data: updated,
  });
});

router.delete('/:id', (req: Request<{ id: string }>, res: Response) => {
  const existed = addinStore.findById(req.params.id);
  if (!existed) {
    res.status(404).json({
      success: false,
      error: { message: 'Addin not found', code: 'NOT_FOUND' },
    });
    return;
  }

  addinStore.delete(req.params.id);
  res.status(204).send();
});

export default router;
