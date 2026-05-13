export interface IAddinEvent {
  eventId: string;
  userId: string;
  addinId: string;
  eventType: string;
  timestamp: string;
  metadata: Record<string, unknown>;
}
