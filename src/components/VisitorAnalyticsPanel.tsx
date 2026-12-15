import { BarChart3, Globe, Monitor, Smartphone, Tablet, Users } from 'lucide-react';
import type { VisitorEventRecord, VisitorStatRecord } from '../types/studio';

interface VisitorAnalyticsPanelProps {
  stats: VisitorStatRecord[];
  events: VisitorEventRecord[];
  loading: boolean;
}

function getLocalTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatEventTime(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts) {
    const d = (ts as { toDate: () => Date }).toDate();
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return '—';
}

function countBy(items: string[]): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = item || 'Unknown';
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export function VisitorAnalyticsPanel({
  stats,
  events,
  loading,
}: VisitorAnalyticsPanelProps) {
  const todayKey = getLocalTodayKey();
  const totalVisits = stats.reduce((sum, s) => sum + (Number(s.visits) || 0), 0);
  const totalUnique = stats.reduce((sum, s) => sum + (Number(s.uniqueVisitors) || 0), 0);
  const todayStat = stats.find((s) => s.date === todayKey);
  const todayVisits = todayStat ? Number(todayStat.visits) || 0 : 0;
  const todayUnique = todayStat ? Number(todayStat.uniqueVisitors) || 0 : 0;

  const recent14 = stats.slice(0, 14);
  const last7Visits = stats
    .slice(0, 7)
    .reduce((sum, s) => sum + (Number(s.visits) || 0), 0);

  const maxDailyVisits = Math.max(
    1,
    ...recent14.map((s) => Number(s.visits) || 0),
  );

  const deviceBreakdown = countBy(events.map((e) => e.deviceType));
  const sourceBreakdown = countBy(events.map((e) => e.source));
  const pageBreakdown = countBy(events.map((e) => e.page));
  const totalEvents = Math.max(1, events.length);

  return (
    <div className="space-y-8">
      {/* Top Visitor KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#1C1C1C] border border-[#D4AF37]/40 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>Total Website Visits</span>
            <Users className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <p className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2 tabular-nums">
            {totalVisits.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-neutral-400 mt-1">All recorded sessions</p>
        </div>

        <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>Today&apos;s Visits</span>
            <BarChart3 className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <p className="font-display text-3xl sm:text-4xl font-semibold text-[#D4AF37] mt-2 tabular-nums">
            {todayVisits.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-neutral-400 mt-1 tabular-nums">
            {todayUnique.toLocaleString('en-IN')} unique today
          </p>
        </div>

        <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>Unique Daily Visitors</span>
            <Globe className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <p className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2 tabular-nums">
            {totalUnique.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-neutral-400 mt-1">Distinct browsers per day</p>
        </div>

        <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>Last 7 Days</span>
            <Smartphone className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <p className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2 tabular-nums">
            {last7Visits.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-neutral-400 mt-1">Recent 7 recorded days</p>
        </div>
      </div>

      {/* Daily Traffic Bar Chart */}
      <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-semibold text-white">
              Daily Customer Visits
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              Each customer browser session on your public website counts once per visit (admin
              visits are excluded).
            </p>
          </div>
          <span className="text-xs text-neutral-400 tabular-nums">
            {recent14.length} day{recent14.length === 1 ? '' : 's'} shown
          </span>
        </div>

        {loading && stats.length === 0 ? (
          <div className="py-10 text-center text-sm text-neutral-400">
            Loading website visitor analytics...
          </div>
        ) : recent14.length === 0 ? (
          <div className="py-10 px-4 bg-[#101010] border border-dashed border-white/15 rounded-xl text-center text-sm text-neutral-400">
            No customer visits recorded yet. Open the public website link or share it with
            customers to watch live traffic appear here.
          </div>
        ) : (
          <div className="space-y-3">
            {recent14.map((day) => {
              const v = Number(day.visits) || 0;
              const u = Number(day.uniqueVisitors) || 0;
              const pct = Math.max(4, Math.round((v / maxDailyVisits) * 100));
              const isToday = day.date === todayKey;

              return (
                <div key={day.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className={isToday ? 'font-semibold text-[#D4AF37]' : 'text-neutral-300'}>
                      {formatDayLabel(day.date)}
                      {isToday ? ' (Today)' : ''}
                    </span>
                    <span className="font-mono-data text-neutral-200 tabular-nums">
                      {v.toLocaleString('en-IN')} visit{v === 1 ? '' : 's'} ·{' '}
                      <span className="text-neutral-400">{u.toLocaleString('en-IN')} unique</span>
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#101010] border border-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#D4AF37] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Device / Source / Landing Page Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-5 space-y-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            Visitor Devices
          </h4>
          {deviceBreakdown.length === 0 ? (
            <p className="text-xs text-neutral-400">No session samples yet.</p>
          ) : (
            <div className="space-y-2.5">
              {deviceBreakdown.map((item) => {
                const pct = Math.round((item.count / totalEvents) * 100);
                return (
                  <div key={item.label} className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 text-neutral-200">
                      {item.label === 'Mobile' ? (
                        <Smartphone className="w-3.5 h-3.5 text-[#D4AF37]" />
                      ) : item.label === 'Tablet' ? (
                        <Tablet className="w-3.5 h-3.5 text-[#D4AF37]" />
                      ) : (
                        <Monitor className="w-3.5 h-3.5 text-[#D4AF37]" />
                      )}
                      <span>{item.label}</span>
                    </span>
                    <span className="font-mono-data text-neutral-300 tabular-nums">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-5 space-y-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            Traffic Sources
          </h4>
          {sourceBreakdown.length === 0 ? (
            <p className="text-xs text-neutral-400">No session samples yet.</p>
          ) : (
            <div className="space-y-2.5">
              {sourceBreakdown.slice(0, 6).map((item) => {
                const pct = Math.round((item.count / totalEvents) * 100);
                return (
                  <div key={item.label} className="flex items-center justify-between text-xs gap-2">
                    <span className="text-neutral-200 truncate">{item.label}</span>
                    <span className="font-mono-data text-neutral-300 tabular-nums shrink-0">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-5 space-y-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            Landing Pages
          </h4>
          {pageBreakdown.length === 0 ? (
            <p className="text-xs text-neutral-400">No session samples yet.</p>
          ) : (
            <div className="space-y-2.5">
              {pageBreakdown.slice(0, 6).map((item) => {
                const pct = Math.round((item.count / totalEvents) * 100);
                return (
                  <div key={item.label} className="flex items-center justify-between text-xs gap-2">
                    <span className="text-neutral-200 capitalize">{item.label}</span>
                    <span className="font-mono-data text-neutral-300 tabular-nums shrink-0">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Customer Sessions Table */}
      <div className="bg-[#1C1C1C] border border-white/10 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl font-semibold text-white">
            Recent Customer Visits (Last {events.length})
          </h3>
          <span className="text-xs text-neutral-400">Privacy-safe · No personal data stored</span>
        </div>

        {events.length === 0 ? (
          <div className="p-8 text-center text-sm text-neutral-400">
            Recent visitor activity will appear here as customers browse your website.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs text-neutral-400">
                  <th className="py-3 px-4 font-medium">Time</th>
                  <th className="py-3 px-4 font-medium">Landing Page</th>
                  <th className="py-3 px-4 font-medium">Device</th>
                  <th className="py-3 px-4 font-medium">Source</th>
                  <th className="py-3 px-4 font-medium">Visitor Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-xs">
                {events.map((evt) => (
                  <tr key={evt.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4 font-mono-data text-neutral-300 whitespace-nowrap">
                      {formatEventTime(evt.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-white capitalize whitespace-nowrap">
                      /{evt.page === 'home' ? '' : evt.page}
                    </td>
                    <td className="py-3 px-4 text-neutral-300 whitespace-nowrap">
                      {evt.deviceType}
                    </td>
                    <td className="py-3 px-4 text-neutral-300">{evt.source}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={
                          evt.isUniqueToday ? 'text-emerald-400 font-medium' : 'text-neutral-400'
                        }
                      >
                        {evt.isUniqueToday ? 'New Today' : 'Returning'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
