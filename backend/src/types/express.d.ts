import { JwtPayload } from 'aws-jwt-verify/jwt-model';

declare global {
  namespace Express {
    interface Request {
      user?: {
        sub: string;
        email: string;
        [key: string]: unknown;
      };
    }
  }
}

export {};
