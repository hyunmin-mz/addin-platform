import { IAddinEvent } from '../types/events';

export interface EventQueryOptions {
  limit?: number;
  offset?: number;
  from?: string;
  to?: string;
  eventType?: string;
}

class EventStore {
  private store: IAddinEvent[] = [];

  save(event: IAddinEvent): IAddinEvent {
    this.store.push(event);
    return event;
  }

  findByUser(userId: string, options: EventQueryOptions = {}): IAddinEvent[] {
    let events = this.store.filter((e) => e.userId === userId);
    events = this.applyEventTypeFilter(events, options);
    events = this.applyDateFilter(events, options);
    return this.applyPagination(events, options);
  }

  findByAddin(addinId: string, options: EventQueryOptions = {}): IAddinEvent[] {
    let events = this.store.filter((e) => e.addinId === addinId);
    events = this.applyEventTypeFilter(events, options);
    events = this.applyDateFilter(events, options);
    return this.applyPagination(events, options);
  }

  findAll(options: EventQueryOptions = {}): IAddinEvent[] {
    let events = [...this.store];
    events = this.applyEventTypeFilter(events, options);
    events = this.applyDateFilter(events, options);
    return this.applyPagination(events, options);
  }

  findByUserAndAddin(userId: string, addinId: string, options: EventQueryOptions = {}): IAddinEvent[] {
    let events = this.store.filter((e) => e.userId === userId && e.addinId === addinId);
    events = this.applyEventTypeFilter(events, options);
    events = this.applyDateFilter(events, options);
    return this.applyPagination(events, options);
  }

  getRecentEvents(limit: number = 50): IAddinEvent[] {
    return this.store.slice(-limit).reverse();
  }

  getEventsToday(): IAddinEvent[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.store.filter((e) => new Date(e.timestamp) >= today);
  }

  getActiveSessions(): IAddinEvent[] {
    const executions = new Map<string, IAddinEvent>();

    for (const event of this.store) {
      const key = `${event.userId}:${event.addinId}`;
      if (event.eventType === 'ADDIN_EXECUTED') {
        executions.set(key, event);
      } else if (event.eventType === 'ADDIN_STOPPED') {
        executions.delete(key);
      }
    }

    return Array.from(executions.values());
  }

  getUniqueUserIds(): string[] {
    return [...new Set(this.store.map((e) => e.userId))];
  }

  getTopAddins(limit: number = 5): { addinId: string; count: number }[] {
    const counts = new Map<string, number>();
    for (const event of this.store) {
      if (event.eventType === 'ADDIN_EXECUTED') {
        counts.set(event.addinId, (counts.get(event.addinId) || 0) + 1);
      }
    }

    return Array.from(counts.entries())
      .map(([addinId, count]) => ({ addinId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  clear(): void {
    this.store = [];
  }

  private applyEventTypeFilter(events: IAddinEvent[], options: EventQueryOptions): IAddinEvent[] {
    if (options.eventType) {
      return events.filter((e) => e.eventType === options.eventType);
    }
    return events;
  }

  private applyDateFilter(events: IAddinEvent[], options: EventQueryOptions): IAddinEvent[] {
    let result = events;
    if (options.from) {
      const fromDate = new Date(options.from);
      result = result.filter((e) => new Date(e.timestamp) >= fromDate);
    }
    if (options.to) {
      const toDate = new Date(options.to);
      result = result.filter((e) => new Date(e.timestamp) <= toDate);
    }
    return result;
  }

  private applyPagination(events: IAddinEvent[], options: EventQueryOptions): IAddinEvent[] {
    const offset = options.offset || 0;
    const limit = options.limit || 50;
    return events.slice(offset, offset + limit);
  }
}

export const eventStore = new EventStore();
