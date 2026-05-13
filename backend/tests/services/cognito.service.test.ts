import { CognitoService } from '../../src/services/cognito.service';

jest.mock('@aws-sdk/client-cognito-identity-provider', () => {
  const mockSend = jest.fn();
  return {
    CognitoIdentityProviderClient: jest.fn(() => ({
      send: mockSend,
    })),
    SignUpCommand: jest.fn((input) => ({ input, type: 'SignUp' })),
    ConfirmSignUpCommand: jest.fn((input) => ({ input, type: 'ConfirmSignUp' })),
    InitiateAuthCommand: jest.fn((input) => ({ input, type: 'InitiateAuth' })),
    GetUserCommand: jest.fn((input) => ({ input, type: 'GetUser' })),
    AuthFlowType: {
      USER_PASSWORD_AUTH: 'USER_PASSWORD_AUTH',
      REFRESH_TOKEN_AUTH: 'REFRESH_TOKEN_AUTH',
    },
  };
});

const getMockSend = () => {
  const { CognitoIdentityProviderClient } = require('@aws-sdk/client-cognito-identity-provider');
  const instance = new CognitoIdentityProviderClient();
  return instance.send as jest.Mock;
};

describe('CognitoService', () => {
  let service: CognitoService;
  let mockSend: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CognitoService();
    mockSend = getMockSend();
  });

  describe('signUp', () => {
    it('should call SignUpCommand with correct parameters', async () => {
      mockSend.mockResolvedValue({
        UserSub: 'test-user-sub',
        UserConfirmed: false,
      });

      const result = await service.signUp('test@example.com', 'Password123!', 'Test User');

      expect(result).toEqual({
        userSub: 'test-user-sub',
        userConfirmed: false,
      });
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should propagate errors from AWS SDK', async () => {
      mockSend.mockRejectedValue(new Error('UsernameExistsException'));

      await expect(
        service.signUp('test@example.com', 'Password123!', 'Test User')
      ).rejects.toThrow('UsernameExistsException');
    });
  });

  describe('confirmSignUp', () => {
    it('should call ConfirmSignUpCommand with correct parameters', async () => {
      mockSend.mockResolvedValue({});

      const result = await service.confirmSignUp('test@example.com', '123456');

      expect(result).toEqual({ confirmed: true });
      expect(mockSend).toHaveBeenCalledTimes(1);
    });
  });

  describe('signIn', () => {
    it('should return tokens on successful authentication', async () => {
      mockSend.mockResolvedValue({
        AuthenticationResult: {
          AccessToken: 'access-token',
          RefreshToken: 'refresh-token',
          IdToken: 'id-token',
          ExpiresIn: 3600,
        },
      });

      const result = await service.signIn('test@example.com', 'Password123!');

      expect(result).toEqual({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        idToken: 'id-token',
        expiresIn: 3600,
      });
    });

    it('should propagate auth errors', async () => {
      mockSend.mockRejectedValue(new Error('NotAuthorizedException'));

      await expect(
        service.signIn('test@example.com', 'WrongPass')
      ).rejects.toThrow('NotAuthorizedException');
    });
  });

  describe('refreshToken', () => {
    it('should return new tokens using refresh token', async () => {
      mockSend.mockResolvedValue({
        AuthenticationResult: {
          AccessToken: 'new-access-token',
          IdToken: 'new-id-token',
          ExpiresIn: 3600,
        },
      });

      const result = await service.refreshToken('refresh-token');

      expect(result).toEqual({
        accessToken: 'new-access-token',
        idToken: 'new-id-token',
        expiresIn: 3600,
      });
    });
  });

  describe('getUserInfo', () => {
    it('should return user attributes', async () => {
      mockSend.mockResolvedValue({
        Username: 'test-user',
        UserAttributes: [
          { Name: 'email', Value: 'test@example.com' },
          { Name: 'name', Value: 'Test User' },
          { Name: 'sub', Value: 'user-sub-id' },
        ],
      });

      const result = await service.getUserInfo('access-token');

      expect(result).toEqual({
        username: 'test-user',
        email: 'test@example.com',
        name: 'Test User',
        sub: 'user-sub-id',
      });
    });
  });
});
