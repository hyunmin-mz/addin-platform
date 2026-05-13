import React, { useEffect, useState } from 'react';
import { Package, Users, Activity, Monitor } from 'lucide-react';
import { getStats, getRecentEvents, DashboardStats, AddinEvent } from '../services/event.service';

const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalAddins: 0,
    activeUsers: 0,
    eventsToday: 0,
    activeSessions: 0,
  });
  const [recentEvents, setRecentEvents] = useState<AddinEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsData, eventsData] = await Promise.all([
          getStats(),
          getRecentEvents(),
        ]);
        setStats(statsData);
        setRecentEvents(eventsData);
      } catch {
        // API not available during development
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const statCards = [
    { label: 'Total Addins', value: stats.totalAddins, icon: Package, color: 'bg-blue-500' },
    { label: 'Active Users', value: stats.activeUsers, icon: Users, color: 'bg-green-500' },
    { label: 'Events Today', value: stats.eventsToday, icon: Activity, color: 'bg-purple-500' },
    { label: 'Active Sessions', value: stats.activeSessions, icon: Monitor, color: 'bg-orange-500' },
  ];

  if (loading) {
    return <div className="text-gray-500">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-4">
              <div className={`${card.color} p-3 rounded-lg`}>
                <card.icon size={24} className="text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recent Events</h2>
        </div>
        <div className="p-6">
          {recentEvents.length === 0 ? (
            <p className="text-gray-500 text-sm">No recent events</p>
          ) : (
            <div className="space-y-3">
              {recentEvents.slice(0, 10).map((event) => (
                <div key={event.eventId} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <span className="text-sm font-medium text-gray-900">{event.eventType}</span>
                    <span className="ml-2 text-sm text-gray-500">by {event.userId}</span>
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(event.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
