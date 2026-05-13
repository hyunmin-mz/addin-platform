import express from 'express';
import request from 'supertest';

jest.mock('aws-jwt-verify', () => {
  const mockVerify = jest.fn();
  return {
    CognitoJwtVerifier: {
      create: jest.fn(() => ({
        verify: mockVerify,
      })),
    },
    __mockVerify: mockVerify,
  };
});

jest.mock('../../src/services/cognito.service', () => ({
  cognitoService: {},
  CognitoService: jest.fn(),
}));

const { __mockVerify: mockVerify } = jest.requireMock('aws-jwt-verify');

import { authMiddleware } from '../../src/middleware/auth';

describe('Auth Middleware', () => {
  let app: express.Express;

  beforeEach(() => {
    jest.clearAllMocks();
    app = express();
    app.use(express.json());
    app.get('/protected', authMiddleware, (req, res) => {
      res.status(200).json({ success: true, user: req.user });
    });
  });

  it('should return 401 when no Authorization header is provided', async () => {
    const res = await request(app).get('/protected');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toBe('Missing or invalid authorization header');
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('should return 401 when Authorization header does not start with Bearer', async () => {
    const res = await request(app)
      .get('/protected')
      .set('Authorization', 'Basic some-credentials');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toBe('Missing or invalid authorization header');
  });

  it('should return 401 when token verification fails', async () => {
    mockVerify.mockRejectedValueOnce(new Error('Token expired'));

    const res = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer invalid-token');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toBe('Invalid or expired token');
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(mockVerify).toHaveBeenCalledWith('invalid-token');
  });

  it('should call next and attach user when token is valid', async () => {
    mockVerify.mockResolvedValueOnce({
      sub: 'user-123',
      email: 'user@example.com',
    });

    const res = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer valid-token');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.sub).toBe('user-123');
    expect(res.body.user.email).toBe('user@example.com');
    expect(mockVerify).toHaveBeenCalledWith('valid-token');
  });

  it('should extract token correctly from Bearer prefix', async () => {
    mockVerify.mockResolvedValueOnce({
      sub: 'user-456',
      email: '',
    });

    const res = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer my.jwt.token');

    expect(res.status).toBe(200);
    expect(mockVerify).toHaveBeenCalledWith('my.jwt.token');
  });
});
