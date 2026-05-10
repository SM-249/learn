'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { TrendingUp, Users, Briefcase, CreditCard, Target, Mail, Activity } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6'];

export default function AnalyticsPage() {
  const { data: overview, isLoading } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: async () => {
      const { data } = await api.get('/analytics/overview');
      return data.data;
    },
  });

  const { data: revenue } = useQuery({
    queryKey: ['analytics-revenue'],
    queryFn: async () => {
      const { data } = await api.get('/analytics/revenue');
      return data.data.map((d: any) => ({ ...d, name: MONTH_NAMES[d.month - 1] }));
    },
  });

  const { data: pipeline } = useQuery({
    queryKey: ['analytics-pipeline'],
    queryFn: async () => {
      const { data } = await api.get('/analytics/pipeline');
      return data.data;
    },
  });

  const { data: leadFunnel } = useQuery({
    queryKey: ['analytics-lead-funnel'],
    queryFn: async () => {
      const { data } = await api.get('/analytics/lead-funnel');
      return data.data;
    },
  });

  const { data: teamPerf } = useQuery({
    queryKey: ['analytics-team'],
    queryFn: async () => {
      const { data } = await api.get('/analytics/team-performance');
      return data.data;
    },
  });

  const { data: emailMetrics } = useQuery({
    queryKey: ['analytics-email'],
    queryFn: async () => {
      const { data } = await api.get('/analytics/email-metrics');
      return data.data;
    },
  });

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>;

  const stats = [
    { label: 'Total Revenue', value: `₹${(overview?.totalRevenue || 0).toLocaleString()}`, icon: TrendingUp, color: 'text-green-500', bg: 'bg-green-500/10' },
    { label: 'Revenue This Month', value: `₹${(overview?.revenueMonth || 0).toLocaleString()}`, icon: CreditCard, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
    { label: 'Total Leads', value: overview?.totalLeads || 0, icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Active Deals', value: overview?.totalDeals || 0, icon: Briefcase, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { label: 'Win Rate', value: `${overview?.winRate || 0}%`, icon: Target, color: 'text-purple-500', bg: 'bg-purple-500/10' },
    { label: 'Open Tasks', value: overview?.openTasks || 0, icon: Activity, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">Business performance metrics and insights.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid-stats" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 24 }}>
        {stats.map((stat, i) => (
          <div key={i} className="stat-card">
            <div className={`stat-icon ${stat.bg} ${stat.color}`}>
              <stat.icon size={24} />
            </div>
            <div>
              <div className="stat-label">{stat.label}</div>
              <div className="stat-value">{stat.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Monthly Revenue (₹)</h3></div>
          <div style={{ padding: '0 20px 20px' }}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={revenue || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-border)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', borderRadius: 8 }}
                  formatter={(v: any) => [`₹${v.toLocaleString()}`, 'Revenue']}
                />
                <Bar dataKey="revenue" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3 className="card-title">Pipeline by Stage</h3></div>
          <div style={{ padding: '0 20px 20px' }}>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={pipeline || []} dataKey="count" nameKey="stage" cx="50%" cy="50%" outerRadius={90} label={({ stage, count }) => `${stage.replace('_', ' ')}: ${count}`} labelLine={false}>
                  {pipeline?.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Lead Funnel</h3></div>
          <div style={{ padding: '0 20px 20px' }}>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={leadFunnel || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-border)" />
                <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                <YAxis dataKey="status" type="category" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} width={100} />
                <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', borderRadius: 8 }} />
                <Bar dataKey="count" fill="#22c55e" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3 className="card-title"><Mail size={16} /> Email Performance</h3></div>
          <div style={{ padding: '16px 20px' }}>
            {[
              { label: 'Total Sent', value: emailMetrics?.sent || 0 },
              { label: 'Opened', value: emailMetrics?.opened || 0 },
              { label: 'Clicked', value: emailMetrics?.clicked || 0 },
              { label: 'Failed', value: emailMetrics?.failed || 0 },
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--bg-border)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{item.value}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--bg-border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Open Rate</span>
              <span style={{ fontWeight: 700, color: 'var(--success)' }}>{emailMetrics?.openRate || 0}%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Click Rate</span>
              <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{emailMetrics?.clickRate || 0}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Team Performance */}
      <div className="card">
        <div className="card-header"><h3 className="card-title">Team Performance</h3></div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Team Member</th>
                <th>Closed Deals</th>
                <th>Completed Tasks</th>
              </tr>
            </thead>
            <tbody>
              {teamPerf?.map((member: any) => (
                <tr key={member.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="avatar" style={{ width: 32, height: 32, fontSize: 13 }}>{member.name.charAt(0)}</div>
                      <span style={{ fontWeight: 600 }}>{member.name}</span>
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-green">{member.closedDeals} deals</span>
                  </td>
                  <td>
                    <span className="badge badge-blue">{member.completedTasks} tasks</span>
                  </td>
                </tr>
              ))}
              {!teamPerf?.length && (
                <tr><td colSpan={3} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No team data available.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
