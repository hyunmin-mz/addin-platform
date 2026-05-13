import request from 'supertest';

jest.mock('../../src/middleware/auth', () => ({
  authMiddleware: (req: any, _res: any, next: any) => {
    req.user = { sub: 'test-user-id', email: 'test@example.com' };
    next();
  },
}));

jest.mock('aws-jwt-verify', () => ({
  CognitoJwtVerifier: {
    create: jest.fn(() => ({
      verify: jest.fn(),
    })),
  },
}));

jest.mock('../../src/services/cognito.service', () => ({
  cognitoService: {
    signUp: jest.fn(),
    confirmSignUp: jest.fn(),
    signIn: jest.fn(),
    refreshToken: jest.fn(),
    getUserInfo: jest.fn(),
  },
  CognitoService: jest.fn(),
}));

jest.mock('../../src/services/kinesis.service', () => ({
  kinesisService: {
    putEvent: jest.fn().mockResolvedValue(undefined),
    putBatchEvents: jest.fn().mockResolvedValue(undefined),
  },
}));

import { app } from '../../src/index';
import { eventStore } from '../../src/models/event.model';

describe('Events Routes', () => {
  beforeEach(() => {
    eventStore.clear();
  });

  describe('POST /api/events/access', () => {
    it('should log an access event and return 201', async () => {
      const res = await request(app)
        .post('/api/events/access')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-1' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.eventType).toBe('ADDIN_ACCESSED');
      expect(res.body.data.userId).toBe('test-user-id');
      expect(res.body.data.addinId).toBe('addin-1');
      expect(res.body.data.eventId).toBeDefined();
      expect(res.body.data.timestamp).toBeDefined();
    });

    it('should return 400 if addinId is missing', async () => {
      const res = await request(app)
        .post('/api/events/access')
        .set('Authorization', 'Bearer test-token')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/events/execute', () => {
    it('should log an execution event and return 201', async () => {
      const res = await request(app)
        .post('/api/events/execute')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-1', metadata: { command: 'draw' } });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.eventType).toBe('ADDIN_EXECUTED');
      expect(res.body.data.metadata).toEqual({ command: 'draw' });
    });

    it('should return 400 if addinId is missing', async () => {
      const res = await request(app)
        .post('/api/events/execute')
        .set('Authorization', 'Bearer test-token')
        .send({ metadata: { command: 'draw' } });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/events/stop', () => {
    it('should log a stop event and return 201', async () => {
      const res = await request(app)
        .post('/api/events/stop')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-1' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.eventType).toBe('ADDIN_STOPPED');
    });

    it('should return 400 if addinId is missing', async () => {
      const res = await request(app)
        .post('/api/events/stop')
        .set('Authorization', 'Bearer test-token')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/events/error', () => {
    it('should log an error event and return 201', async () => {
      const res = await request(app)
        .post('/api/events/error')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-1', error: 'Plugin crashed' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.eventType).toBe('ADDIN_ERROR');
      expect(res.body.data.metadata).toEqual({ error: 'Plugin crashed' });
    });

    it('should return 400 if addinId is missing', async () => {
      const res = await request(app)
        .post('/api/events/error')
        .set('Authorization', 'Bearer test-token')
        .send({ error: 'Plugin crashed' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return 400 if error message is missing', async () => {
      const res = await request(app)
        .post('/api/events/error')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-1' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/events/history', () => {
    it('should return all events when no filters are provided', async () => {
      await request(app)
        .post('/api/events/access')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-1' });

      await request(app)
        .post('/api/events/execute')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-2' });

      const res = await request(app)
        .get('/api/events/history')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);
    });

    it('should filter events by userId', async () => {
      await request(app)
        .post('/api/events/access')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-1' });

      const res = await request(app)
        .get('/api/events/history?userId=test-user-id')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });

    it('should filter events by addinId', async () => {
      await request(app)
        .post('/api/events/access')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-1' });

      await request(app)
        .post('/api/events/access')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-2' });

      const res = await request(app)
        .get('/api/events/history?addinId=addin-1')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].addinId).toBe('addin-1');
    });

    it('should filter events by date range', async () => {
      await request(app)
        .post('/api/events/access')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-1' });

      const futureDate = new Date(Date.now() + 86400000).toISOString();
      const res = await request(app)
        .get(`/api/events/history?from=${futureDate}`)
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });

    it('should return empty array when no matching userId', async () => {
      const res = await request(app)
        .get('/api/events/history?userId=nonexistent')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });

    it('should filter events by eventType', async () => {
      await request(app)
        .post('/api/events/access')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-1' });

      await request(app)
        .post('/api/events/execute')
        .set('Authorization', 'Bearer test-token')
        .send({ addinId: 'addin-1' });

      const res = await request(app)
        .get('/api/events/history?eventType=ADDIN_ACCESSED')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].eventType).toBe('ADDIN_ACCESSED');
    });
  });
});
