import dotenv from 'dotenv';

dotenv.config();

export interface Config {
  port: number;
  awsRegion: string;
  cognitoUserPoolId: string;
  cognitoClientId: string;
  kinesisStreamName: string;
}

function getEnvVar(name: string, defaultValue?: string): string {
  const value = process.env[name] || defaultValue;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config: Config = {
  port: parseInt(process.env.PORT || '3000', 10),
  awsRegion: getEnvVar('AWS_REGION', 'ap-northeast-2'),
  cognitoUserPoolId: getEnvVar('COGNITO_USER_POOL_ID', 'local-pool-id'),
  cognitoClientId: getEnvVar('COGNITO_CLIENT_ID', 'local-client-id'),
  kinesisStreamName: getEnvVar('KINESIS_STREAM_NAME', 'addin-events'),
};
