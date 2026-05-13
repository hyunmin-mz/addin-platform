import request from 'supertest';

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

import { app } from '../../src/index';
import { cognitoService } from '../../src/services/cognito.service';

const mockedCognitoService = cognitoService as jest.Mocked<typeof cognitoService>;

describe('Auth Routes', () => {
  describe('POST /api/auth/signup', () => {
    it('should create a new user', async () => {
      mockedCognitoService.signUp.mockResolvedValue({
        userSub: 'new-user-sub',
        userConfirmed: false,
      });

      const res = await request(app)
        .post('/api/auth/signup')
        .send({ email: 'test@example.com', password: 'Password123!', name: 'Test User' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.userSub).toBe('new-user-sub');
    });

    it('should return 400 if email is missing', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ password: 'Password123!', name: 'Test User' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return 400 if password is missing', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ email: 'test@example.com', name: 'Test User' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return 400 if name is missing', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ email: 'test@example.com', password: 'Password123!' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/confirm', () => {
    it('should confirm user signup', async () => {
      mockedCognitoService.confirmSignUp.mockResolvedValue({ confirmed: true });

      const res = await request(app)
        .post('/api/auth/confirm')
        .send({ email: 'test@example.com', code: '123456' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.confirmed).toBe(true);
    });

    it('should return 400 if email or code is missing', async () => {
      const res = await request(app)
        .post('/api/auth/confirm')
        .send({ email: 'test@example.com' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should return tokens on successful login', async () => {
      mockedCognitoService.signIn.mockResolvedValue({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        idToken: 'id-token',
        expiresIn: 3600,
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'Password123!' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBe('access-token');
    });

    it('should return 400 if credentials are missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('should return new tokens', async () => {
      mockedCognitoService.refreshToken.mockResolvedValue({
        accessToken: 'new-access-token',
        idToken: 'new-id-token',
        expiresIn: 3600,
      });

      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'refresh-token' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBe('new-access-token');
    });

    it('should return 400 if refresh token is missing', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return current user info', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer test-token');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.sub).toBe('test-user-id');
    });
  });
});
