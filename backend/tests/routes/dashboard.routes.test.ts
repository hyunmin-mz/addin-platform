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
import { addinStore } from '../../src/models/addin.model';
import { IAddinEvent } from '../../src/types/events';

describe('Dashboard Routes', () => {
  beforeEach(() => {
    eventStore.clear();
    addinStore.clear();
  });

  describe('GET /api/dashboard/stats', () => {
    it('should return dashboard statistics', async () => {
      addinStore.create({
        name: 'Addin 1',
        version: '1.0.0',
        description: 'Test',
        publisher: 'Publisher A',
        downloadUrl: 'https://example.com/1.zip',
      });

      const event: IAddinEvent = {
        eventId: 'evt-1',
        userId: 'user-1',
        addinId: 'addin-1',
        eventType: 'ADDIN_EXECUTED',
        timestamp: new Date().toISOString(),
        metadata: {},
      };
      eventStore.save(event);

      const res = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalUsers).toBe(1);
      expect(res.body.data.activeAddins).toBe(1);
      expect(res.body.data.eventsToday).toBe(1);
      expect(res.body.data.topAddins).toHaveLength(1);
      expect(res.body.data.topAddins[0]).toEqual({ addinId: 'addin-1', count: 1 });
    });

    it('should return zeros when no data exists', async () => {
      const res = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.data.totalUsers).toBe(0);
      expect(res.body.data.activeAddins).toBe(0);
      expect(res.body.data.eventsToday).toBe(0);
      expect(res.body.data.topAddins).toHaveLength(0);
    });
  });

  describe('GET /api/dashboard/active-sessions', () => {
    it('should return active sessions', async () => {
      const executeEvent: IAddinEvent = {
        eventId: 'evt-1',
        userId: 'user-1',
        addinId: 'addin-1',
        eventType: 'ADDIN_EXECUTED',
        timestamp: new Date().toISOString(),
        metadata: {},
      };
      eventStore.save(executeEvent);

      const res = await request(app)
        .get('/api/dashboard/active-sessions')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].userId).toBe('user-1');
      expect(res.body.data[0].addinId).toBe('addin-1');
    });

    it('should not include stopped sessions', async () => {
      eventStore.save({
        eventId: 'evt-1',
        userId: 'user-1',
        addinId: 'addin-1',
        eventType: 'ADDIN_EXECUTED',
        timestamp: new Date().toISOString(),
        metadata: {},
      });
      eventStore.save({
        eventId: 'evt-2',
        userId: 'user-1',
        addinId: 'addin-1',
        eventType: 'ADDIN_STOPPED',
        timestamp: new Date().toISOString(),
        metadata: {},
      });

      const res = await request(app)
        .get('/api/dashboard/active-sessions')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });

    it('should return empty array when no sessions', async () => {
      const res = await request(app)
        .get('/api/dashboard/active-sessions')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });
  });

  describe('GET /api/dashboard/recent-events', () => {
    it('should return recent events', async () => {
      eventStore.save({
        eventId: 'evt-1',
        userId: 'user-1',
        addinId: 'addin-1',
        eventType: 'ADDIN_ACCESSED',
        timestamp: new Date().toISOString(),
        metadata: {},
      });
      eventStore.save({
        eventId: 'evt-2',
        userId: 'user-2',
        addinId: 'addin-2',
        eventType: 'ADDIN_EXECUTED',
        timestamp: new Date().toISOString(),
        metadata: {},
      });

      const res = await request(app)
        .get('/api/dashboard/recent-events')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);
    });

    it('should return events in reverse chronological order', async () => {
      eventStore.save({
        eventId: 'evt-1',
        userId: 'user-1',
        addinId: 'addin-1',
        eventType: 'ADDIN_ACCESSED',
        timestamp: '2024-01-01T00:00:00.000Z',
        metadata: {},
      });
      eventStore.save({
        eventId: 'evt-2',
        userId: 'user-2',
        addinId: 'addin-2',
        eventType: 'ADDIN_EXECUTED',
        timestamp: '2024-01-02T00:00:00.000Z',
        metadata: {},
      });

      const res = await request(app)
        .get('/api/dashboard/recent-events')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.data[0].eventId).toBe('evt-2');
      expect(res.body.data[1].eventId).toBe('evt-1');
    });

    it('should return empty array when no events', async () => {
      const res = await request(app)
        .get('/api/dashboard/recent-events')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });
  });
});
