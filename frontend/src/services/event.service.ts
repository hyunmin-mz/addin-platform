import apiClient from './api';

export interface AddinEvent {
  eventId: string;
  userId: string;
  addinId: string;
  eventType: string;
  timestamp: string;
  metadata: Record<string, unknown>;
}

export interface EventFilters {
  userId?: string;
  addinId?: string;
  from?: string;
  to?: string;
  eventType?: string;
}

export interface DashboardStats {
  totalAddins: number;
  activeUsers: number;
  eventsToday: number;
  activeSessions: number;
}

export interface ActiveSession {
  userId: string;
  addinId: string;
  startedAt: string;
}

export const getEvents = async (filters?: EventFilters): Promise<AddinEvent[]> => {
  const params = new URLSearchParams();
  if (filters?.userId) params.append('userId', filters.userId);
  if (filters?.addinId) params.append('addinId', filters.addinId);
  if (filters?.from) params.append('from', filters.from);
  if (filters?.to) params.append('to', filters.to);
  if (filters?.eventType) params.append('eventType', filters.eventType);

  const response = await apiClient.get(`/events/history?${params.toString()}`);
  return response.data;
};

export const getStats = async (): Promise<DashboardStats> => {
  const response = await apiClient.get('/dashboard/stats');
  return response.data;
};

export const getActiveSessions = async (): Promise<ActiveSession[]> => {
  const response = await apiClient.get('/dashboard/active-sessions');
  return response.data;
};

export const getRecentEvents = async (): Promise<AddinEvent[]> => {
  const response = await apiClient.get('/dashboard/recent-events');
  return response.data;
};
