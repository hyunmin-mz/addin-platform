import { v4 as uuidv4 } from 'uuid';
import { IAddinEvent } from '../types/events';
import { kinesisService } from './kinesis.service';
import { eventStore } from '../models/event.model';

export type EventType =
  | 'ADDIN_ACCESSED'
  | 'ADDIN_EXECUTED'
  | 'ADDIN_STOPPED'
  | 'ADDIN_ERROR'
  | 'USER_LOGIN'
  | 'USER_LOGOUT';

class EventService {
  async logAccess(userId: string, addinId: string): Promise<IAddinEvent> {
    return this.createAndLogEvent(userId, addinId, 'ADDIN_ACCESSED', {});
  }

  async logExecution(userId: string, addinId: string, metadata: Record<string, unknown> = {}): Promise<IAddinEvent> {
    return this.createAndLogEvent(userId, addinId, 'ADDIN_EXECUTED', metadata);
  }

  async logStop(userId: string, addinId: string): Promise<IAddinEvent> {
    return this.createAndLogEvent(userId, addinId, 'ADDIN_STOPPED', {});
  }

  async logError(userId: string, addinId: string, error: string): Promise<IAddinEvent> {
    return this.createAndLogEvent(userId, addinId, 'ADDIN_ERROR', { error });
  }

  private async createAndLogEvent(
    userId: string,
    addinId: string,
    eventType: EventType,
    metadata: Record<string, unknown>
  ): Promise<IAddinEvent> {
    const event: IAddinEvent = {
      eventId: uuidv4(),
      userId,
      addinId,
      eventType,
      timestamp: new Date().toISOString(),
      metadata,
    };

    eventStore.save(event);

    try {
      await kinesisService.putEvent(event);
    } catch (error) {
      console.error('Failed to send event to Kinesis:', (error as Error).message);
    }

    return event;
  }
}

export const eventService = new EventService();
