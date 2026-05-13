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

import { app } from '../../src/index';
import { addinStore } from '../../src/models/addin.model';

describe('Addin Routes', () => {
  beforeEach(() => {
    addinStore.clear();
  });

  describe('POST /api/addins', () => {
    it('should create a new addin', async () => {
      const res = await request(app)
        .post('/api/addins')
        .set('Authorization', 'Bearer test-token')
        .send({
          name: 'Test Addin',
          version: '1.0.0',
          description: 'A test addin',
          publisher: 'Test Publisher',
          downloadUrl: 'https://example.com/addin.zip',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Test Addin');
      expect(res.body.data.version).toBe('1.0.0');
      expect(res.body.data.isActive).toBe(true);
      expect(res.body.data.id).toBeDefined();
    });

    it('should return 400 if required fields are missing', async () => {
      const res = await request(app)
        .post('/api/addins')
        .set('Authorization', 'Bearer test-token')
        .send({ name: 'Test Addin' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/addins', () => {
    it('should return all addins', async () => {
      addinStore.create({
        name: 'Addin 1',
        version: '1.0.0',
        description: 'First addin',
        publisher: 'Publisher A',
        downloadUrl: 'https://example.com/1.zip',
      });
      addinStore.create({
        name: 'Addin 2',
        version: '2.0.0',
        description: 'Second addin',
        publisher: 'Publisher B',
        downloadUrl: 'https://example.com/2.zip',
      });

      const res = await request(app)
        .get('/api/addins')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);
    });

    it('should return empty array when no addins exist', async () => {
      const res = await request(app)
        .get('/api/addins')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });
  });

  describe('GET /api/addins/:id', () => {
    it('should return an addin by id', async () => {
      const addin = addinStore.create({
        name: 'Test Addin',
        version: '1.0.0',
        description: 'Test',
        publisher: 'Publisher',
        downloadUrl: 'https://example.com/test.zip',
      });

      const res = await request(app)
        .get(`/api/addins/${addin.id}`)
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(addin.id);
    });

    it('should return 404 for non-existent addin', async () => {
      const res = await request(app)
        .get('/api/addins/non-existent-id')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/addins/:id', () => {
    it('should update an existing addin', async () => {
      const addin = addinStore.create({
        name: 'Test Addin',
        version: '1.0.0',
        description: 'Test',
        publisher: 'Publisher',
        downloadUrl: 'https://example.com/test.zip',
      });

      const res = await request(app)
        .put(`/api/addins/${addin.id}`)
        .set('Authorization', 'Bearer test-token')
        .send({ name: 'Updated Addin', version: '2.0.0' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Updated Addin');
      expect(res.body.data.version).toBe('2.0.0');
    });

    it('should return 404 for non-existent addin', async () => {
      const res = await request(app)
        .put('/api/addins/non-existent-id')
        .set('Authorization', 'Bearer test-token')
        .send({ name: 'Updated' });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('DELETE /api/addins/:id', () => {
    it('should delete an existing addin', async () => {
      const addin = addinStore.create({
        name: 'Test Addin',
        version: '1.0.0',
        description: 'Test',
        publisher: 'Publisher',
        downloadUrl: 'https://example.com/test.zip',
      });

      const res = await request(app)
        .delete(`/api/addins/${addin.id}`)
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(204);
    });

    it('should return 404 for non-existent addin', async () => {
      const res = await request(app)
        .delete('/api/addins/non-existent-id')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
