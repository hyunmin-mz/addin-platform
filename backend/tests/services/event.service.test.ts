jest.mock('aws-jwt-verify', () => ({
  CognitoJwtVerifier: {
    create: jest.fn(() => ({
      verify: jest.fn(),
    })),
  },
}));

jest.mock('../../src/services/kinesis.service', () => ({
  kinesisService: {
    putEvent: jest.fn().mockResolvedValue(undefined),
    putBatchEvents: jest.fn().mockResolvedValue(undefined),
  },
}));

import { eventService } from '../../src/services/event.service';
import { kinesisService } from '../../src/services/kinesis.service';
import { eventStore } from '../../src/models/event.model';

describe('EventService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    eventStore.clear();
  });

  describe('logAccess', () => {
    it('should create an ADDIN_ACCESSED event', async () => {
      const event = await eventService.logAccess('user-1', 'addin-1');

      expect(event.eventType).toBe('ADDIN_ACCESSED');
      expect(event.userId).toBe('user-1');
      expect(event.addinId).toBe('addin-1');
      expect(event.eventId).toBeDefined();
      expect(event.timestamp).toBeDefined();
      expect(event.metadata).toEqual({});
    });

    it('should send event to Kinesis', async () => {
      const event = await eventService.logAccess('user-1', 'addin-1');

      expect(kinesisService.putEvent).toHaveBeenCalledWith(event);
    });

    it('should save event to store', async () => {
      await eventService.logAccess('user-1', 'addin-1');

      const stored = eventStore.findByUser('user-1');
      expect(stored).toHaveLength(1);
      expect(stored[0].eventType).toBe('ADDIN_ACCESSED');
    });
  });

  describe('logExecution', () => {
    it('should create an ADDIN_EXECUTED event with metadata', async () => {
      const metadata = { version: '2.0.0', command: 'draw' };
      const event = await eventService.logExecution('user-1', 'addin-1', metadata);

      expect(event.eventType).toBe('ADDIN_EXECUTED');
      expect(event.metadata).toEqual(metadata);
    });

    it('should default metadata to empty object', async () => {
      const event = await eventService.logExecution('user-1', 'addin-1');

      expect(event.metadata).toEqual({});
    });
  });

  describe('logStop', () => {
    it('should create an ADDIN_STOPPED event', async () => {
      const event = await eventService.logStop('user-1', 'addin-1');

      expect(event.eventType).toBe('ADDIN_STOPPED');
      expect(event.userId).toBe('user-1');
      expect(event.addinId).toBe('addin-1');
    });
  });

  describe('logError', () => {
    it('should create an ADDIN_ERROR event with error in metadata', async () => {
      const event = await eventService.logError('user-1', 'addin-1', 'Something went wrong');

      expect(event.eventType).toBe('ADDIN_ERROR');
      expect(event.metadata).toEqual({ error: 'Something went wrong' });
    });
  });

  describe('Kinesis failure handling', () => {
    it('should not throw if Kinesis call fails', async () => {
      (kinesisService.putEvent as jest.Mock).mockRejectedValueOnce(new Error('Kinesis down'));

      const event = await eventService.logAccess('user-1', 'addin-1');

      expect(event).toBeDefined();
      expect(event.eventType).toBe('ADDIN_ACCESSED');
    });

    it('should still save event to store when Kinesis fails', async () => {
      (kinesisService.putEvent as jest.Mock).mockRejectedValueOnce(new Error('Kinesis down'));

      await eventService.logAccess('user-1', 'addin-1');

      const stored = eventStore.findByUser('user-1');
      expect(stored).toHaveLength(1);
    });
  });
});
