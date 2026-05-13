import { KinesisClient, PutRecordCommand, PutRecordsCommand } from '@aws-sdk/client-kinesis';
import { IAddinEvent } from '../../src/types/events';

jest.mock('@aws-sdk/client-kinesis', () => {
  const mockSend = jest.fn();
  return {
    KinesisClient: jest.fn(() => ({ send: mockSend })),
    PutRecordCommand: jest.fn(),
    PutRecordsCommand: jest.fn(),
    __mockSend: mockSend,
  };
});

jest.mock('aws-jwt-verify', () => ({
  CognitoJwtVerifier: {
    create: jest.fn(() => ({
      verify: jest.fn(),
    })),
  },
}));

const { __mockSend: mockSend } = jest.requireMock('@aws-sdk/client-kinesis');

import { kinesisService } from '../../src/services/kinesis.service';

describe('KinesisService', () => {
  const mockEvent: IAddinEvent = {
    eventId: 'event-123',
    userId: 'user-456',
    addinId: 'addin-789',
    eventType: 'ADDIN_EXECUTED',
    timestamp: '2024-01-01T00:00:00.000Z',
    metadata: { version: '1.0.0' },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('putEvent', () => {
    it('should send a PutRecord command with correct parameters', async () => {
      mockSend.mockResolvedValueOnce({});

      await kinesisService.putEvent(mockEvent);

      expect(PutRecordCommand).toHaveBeenCalledWith({
        StreamName: 'addin-events',
        Data: Buffer.from(JSON.stringify(mockEvent)),
        PartitionKey: 'user-456',
      });
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should retry on failure and succeed', async () => {
      mockSend.mockRejectedValueOnce(new Error('Network error'));
      mockSend.mockResolvedValueOnce({});

      await kinesisService.putEvent(mockEvent);

      expect(mockSend).toHaveBeenCalledTimes(2);
    });

    it('should throw after max retries exhausted', async () => {
      mockSend.mockRejectedValue(new Error('Persistent failure'));

      await expect(kinesisService.putEvent(mockEvent)).rejects.toThrow('Persistent failure');

      expect(mockSend).toHaveBeenCalledTimes(3);
    });

    it('should use userId as partition key', async () => {
      mockSend.mockResolvedValueOnce({});

      const event = { ...mockEvent, userId: 'specific-user' };
      await kinesisService.putEvent(event);

      expect(PutRecordCommand).toHaveBeenCalledWith(
        expect.objectContaining({ PartitionKey: 'specific-user' })
      );
    });
  });

  describe('putBatchEvents', () => {
    it('should send a PutRecords command with all events', async () => {
      mockSend.mockResolvedValueOnce({});

      const events = [mockEvent, { ...mockEvent, eventId: 'event-456', userId: 'user-789' }];
      await kinesisService.putBatchEvents(events);

      expect(PutRecordsCommand).toHaveBeenCalledWith({
        StreamName: 'addin-events',
        Records: [
          { Data: Buffer.from(JSON.stringify(events[0])), PartitionKey: 'user-456' },
          { Data: Buffer.from(JSON.stringify(events[1])), PartitionKey: 'user-789' },
        ],
      });
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should not call Kinesis for empty events array', async () => {
      await kinesisService.putBatchEvents([]);

      expect(mockSend).not.toHaveBeenCalled();
    });

    it('should retry batch on failure', async () => {
      mockSend.mockRejectedValueOnce(new Error('Network error'));
      mockSend.mockResolvedValueOnce({});

      await kinesisService.putBatchEvents([mockEvent]);

      expect(mockSend).toHaveBeenCalledTimes(2);
    });

    it('should throw after max retries for batch', async () => {
      mockSend.mockRejectedValue(new Error('Batch failure'));

      await expect(kinesisService.putBatchEvents([mockEvent])).rejects.toThrow('Batch failure');

      expect(mockSend).toHaveBeenCalledTimes(3);
    });

    it('should retry failed records from partial failure response', async () => {
      const events = [
        mockEvent,
        { ...mockEvent, eventId: 'event-456', userId: 'user-789' },
      ];

      // First call: partial failure - second record fails
      mockSend.mockResolvedValueOnce({
        FailedRecordCount: 1,
        Records: [
          { SequenceNumber: '123', ShardId: 'shard-1' },
          { ErrorCode: 'ProvisionedThroughputExceededException', ErrorMessage: 'Rate exceeded' },
        ],
      });
      // Second call: all succeed
      mockSend.mockResolvedValueOnce({
        FailedRecordCount: 0,
        Records: [
          { SequenceNumber: '124', ShardId: 'shard-1' },
        ],
      });

      await kinesisService.putBatchEvents(events);

      expect(mockSend).toHaveBeenCalledTimes(2);
      // Second call should only contain the failed record
      expect(PutRecordsCommand).toHaveBeenCalledTimes(2);
      const secondCallArgs = (PutRecordsCommand as unknown as jest.Mock).mock.calls[1][0];
      expect(secondCallArgs.Records).toHaveLength(1);
      expect(secondCallArgs.Records[0].PartitionKey).toBe('user-789');
    });

    it('should log and return when partial failures persist after max retries', async () => {
      // All 3 attempts return partial failures
      mockSend.mockResolvedValue({
        FailedRecordCount: 1,
        Records: [
          { ErrorCode: 'InternalFailure', ErrorMessage: 'Internal error' },
        ],
      });

      // Should not throw, just log
      await kinesisService.putBatchEvents([mockEvent]);

      expect(mockSend).toHaveBeenCalledTimes(3);
    });
  });
});
