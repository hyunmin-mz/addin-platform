import { KinesisClient, PutRecordCommand, PutRecordsCommand } from '@aws-sdk/client-kinesis';
import { config } from '../config';
import { IAddinEvent } from '../types/events';

const MAX_RETRIES = 3;

class KinesisService {
  private client: KinesisClient;
  private streamName: string;

  constructor() {
    this.client = new KinesisClient({ region: config.awsRegion });
    this.streamName = config.kinesisStreamName;
  }

  async putEvent(event: IAddinEvent): Promise<void> {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const command = new PutRecordCommand({
          StreamName: this.streamName,
          Data: Buffer.from(JSON.stringify(event)),
          PartitionKey: event.userId,
        });

        await this.client.send(command);
        return;
      } catch (error) {
        lastError = error as Error;
        console.error(
          `Kinesis putEvent failed (attempt ${attempt + 1}/${MAX_RETRIES}):`,
          (error as Error).message
        );

        if (attempt < MAX_RETRIES - 1) {
          await this.delay(Math.pow(2, attempt) * 100);
        }
      }
    }

    throw lastError;
  }

  async putBatchEvents(events: IAddinEvent[]): Promise<void> {
    if (events.length === 0) return;

    let remainingEvents = events;
    let lastError: Error | undefined;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const records = remainingEvents.map((event) => ({
          Data: Buffer.from(JSON.stringify(event)),
          PartitionKey: event.userId,
        }));

        const command = new PutRecordsCommand({
          StreamName: this.streamName,
          Records: records,
        });

        const result = await this.client.send(command);

        if (result.FailedRecordCount && result.FailedRecordCount > 0) {
          const failedEvents: IAddinEvent[] = [];
          const resultRecords = result.Records || [];
          for (let i = 0; i < resultRecords.length; i++) {
            if (resultRecords[i].ErrorCode) {
              failedEvents.push(remainingEvents[i]);
              console.error(
                `Kinesis partial failure for event ${remainingEvents[i].eventId}: ${resultRecords[i].ErrorCode} - ${resultRecords[i].ErrorMessage}`
              );
            }
          }

          if (attempt < MAX_RETRIES - 1) {
            remainingEvents = failedEvents;
            await this.delay(Math.pow(2, attempt) * 100);
            continue;
          } else {
            console.error(
              `Kinesis putBatchEvents: ${failedEvents.length} records failed after ${MAX_RETRIES} attempts`
            );
            return;
          }
        }

        return;
      } catch (error) {
        lastError = error as Error;
        console.error(
          `Kinesis putBatchEvents failed (attempt ${attempt + 1}/${MAX_RETRIES}):`,
          (error as Error).message
        );

        if (attempt < MAX_RETRIES - 1) {
          await this.delay(Math.pow(2, attempt) * 100);
        }
      }
    }

    throw lastError;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const kinesisService = new KinesisService();
