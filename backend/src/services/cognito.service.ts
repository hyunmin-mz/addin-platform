import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  GetUserCommand,
  AuthFlowType,
} from '@aws-sdk/client-cognito-identity-provider';
import { config } from '../config';

export class CognitoService {
  private client: CognitoIdentityProviderClient;
  private clientId: string;

  constructor() {
    this.client = new CognitoIdentityProviderClient({
      region: config.awsRegion,
    });
    this.clientId = config.cognitoClientId;
  }

  async signUp(email: string, password: string, name: string) {
    const command = new SignUpCommand({
      ClientId: this.clientId,
      Username: email,
      Password: password,
      UserAttributes: [
        { Name: 'email', Value: email },
        { Name: 'name', Value: name },
      ],
    });

    const response = await this.client.send(command);
    return {
      userSub: response.UserSub,
      userConfirmed: response.UserConfirmed,
    };
  }

  async confirmSignUp(email: string, code: string) {
    const command = new ConfirmSignUpCommand({
      ClientId: this.clientId,
      Username: email,
      ConfirmationCode: code,
    });

    await this.client.send(command);
    return { confirmed: true };
  }

  async signIn(email: string, password: string) {
    const command = new InitiateAuthCommand({
      ClientId: this.clientId,
      AuthFlow: AuthFlowType.USER_PASSWORD_AUTH,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password,
      },
    });

    const response = await this.client.send(command);
    return {
      accessToken: response.AuthenticationResult?.AccessToken,
      refreshToken: response.AuthenticationResult?.RefreshToken,
      idToken: response.AuthenticationResult?.IdToken,
      expiresIn: response.AuthenticationResult?.ExpiresIn,
    };
  }

  async refreshToken(refreshToken: string) {
    const command = new InitiateAuthCommand({
      ClientId: this.clientId,
      AuthFlow: AuthFlowType.REFRESH_TOKEN_AUTH,
      AuthParameters: {
        REFRESH_TOKEN: refreshToken,
      },
    });

    const response = await this.client.send(command);
    return {
      accessToken: response.AuthenticationResult?.AccessToken,
      idToken: response.AuthenticationResult?.IdToken,
      expiresIn: response.AuthenticationResult?.ExpiresIn,
    };
  }

  async getUserInfo(accessToken: string) {
    const command = new GetUserCommand({
      AccessToken: accessToken,
    });

    const response = await this.client.send(command);
    const attributes = response.UserAttributes || [];

    const getAttr = (name: string) =>
      attributes.find((a) => a.Name === name)?.Value || '';

    return {
      username: response.Username,
      email: getAttr('email'),
      name: getAttr('name'),
      sub: getAttr('sub'),
    };
  }
}

export const cognitoService = new CognitoService();
