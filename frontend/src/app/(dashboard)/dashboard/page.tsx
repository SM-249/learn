'use client';

import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  TrendingUp, Building2, Activity, CreditCard, Plus, ArrowUpRight,
  ArrowDownRight, ChevronRight, Sparkles, DollarSign, Clock,
  CheckSquare, LogIn, AlertCircle, CheckCircle, Calendar,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as ReTooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Avatar } from '@/components/ui/avatar';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';

const fadeUp = {
  hidden:  { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.06, duration: 0.35, ease: [0.25, 0.1, 0.25, 1] as [number,number,number,number] },
  }),
};
const staggerContainer = { hidden: {}, visible: { transition: { staggerChildren: 0.07 } } };

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const STAGE_COLORS: Record<string, string> = {
  NEW: '#7c3aed', CONTACTED: '#6366f1', PROPOSAL_SENT: '#2563eb',
  NEGOTIATION: '#0891b2', CLOSED_WON: '#16a34a', CLOSED_LOST: '#ef4444',
};
const ACTIVITY_COLORS: Record<string, string> = {
  CREATE: 'var(--accent)', UPDATE: 'var(--info)', DELETE: 'var(--danger)',
};
const PRIORITY_COLORS: Record<string, string> = {
  URGENT: '#ef4444', HIGH: '#f59e0b', NORMAL: '#6366f1', LOW: '#6b7280',
};

function formatRelativeTime(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-overlay)', border: '1px solid var(--bg-border-strong)', borderRadius: 10, padding: '10px 14px', boxShadow: 'var(--shadow)', fontSize: 12 }}>
      <p style={{ color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <div key={i} style={{ color: p.color || 'var(--text-primary)', fontWeight: 700, display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, display: 'inline-block' }} />
          {p.name === 'revenue' ? formatCurrency(p.value) : p.value}
        </div>
      ))}
    </div>
  );
}

/* Live elapsed time counter */
function LiveElapsed({ since }: { since: string }) {
  const calc = () => {
    const diff = Math.floor((Date.now() - new Date(since).getTime()) / 1000);
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    return `${h > 0 ? h + 'h ' : ''}${m}m ${String(s).padStart(2, '0')}s`;
  };
  const [elapsed, setElapsed] = useState(calc);
  useEffect(() => {
    const t = setInterval(() => setElapsed(calc()), 1000);
    return () => clearInterval(t);
  }, [since]);
  return <strong>{elapsed}</strong>;
}

/* ══════════════ STAFF DASHBOARD ══════════════ */
function StaffDashboard() {
  const { user } = useAuth();

  const { data: overview } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: async () => { const { data } = await api.get('/analytics/overview'); return data.data; },
  });

  const { data: tasksData } = useQuery({
    queryKey: ['my-tasks'],
    queryFn: async () => {
      const { data } = await api.get('/tasks', { params: { limit: 8 } });
      return data.data;
    },
  });

  const { data: todayAttendance } = useQuery({
    queryKey: ['attendance-today'],
    queryFn: async () => { const { data } = await api.get('/attendance/today'); return data.data; },
  });

  const { data: calendarData } = useQuery({
    queryKey: ['my-calendar-today'],
    queryFn: async () => {
      const today = new Date();
      const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 7);
      const { data } = await api.get('/calendar', {
        params: { start: today.toISOString(), end: tomorrow.toISOString() },
      });
      return data.data;
    },
  });

  const tasks = tasksData || [];
  const events = calendarData || [];

  const pendingTasks = tasks.filter((t: any) => t.status !== 'DONE');
  const isPunchedIn = !!todayAttendance && !todayAttendance.punchOut;
  const isDone = !!todayAttendance?.punchOut;

  return (
    <div>
      <motion.div className="page-header" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={22} style={{ color: 'var(--accent)' }} />
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="page-subtitle">{format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
        </div>
        <Link href="/attendance">
          <Button variant={isPunchedIn ? 'secondary' : 'primary'} size="sm">
            <LogIn size={13} />
            {isDone ? 'View Attendance' : isPunchedIn ? 'Punch Out' : 'Punch In'}
          </Button>
        </Link>
      </motion.div>

      {/* Attendance status banner */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <div className="info-banner" style={{
          background: isDone ? 'rgba(22,163,74,0.08)' : isPunchedIn ? 'rgba(245,158,11,0.08)' : 'rgba(239,68,68,0.08)',
          border: `1px solid ${isDone ? 'rgba(22,163,74,0.25)' : isPunchedIn ? 'rgba(245,158,11,0.25)' : 'rgba(239,68,68,0.25)'}`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Clock size={16} color={isDone ? '#16a34a' : isPunchedIn ? '#f59e0b' : '#ef4444'} />
            <span style={{ fontSize: 14, fontWeight: 600, color: isDone ? '#16a34a' : isPunchedIn ? '#92400e' : '#991b1b' }}>
              {isDone
                ? `✓ Attendance done today - ${todayAttendance?.hoursWorked?.toFixed(1) ?? '0'}h worked`
                : isPunchedIn
                ? <>Working since {todayAttendance?.punchIn ? format(new Date(todayAttendance.punchIn), 'hh:mm a') : '--:-- --'} · <LiveElapsed since={todayAttendance?.punchIn ?? ''} /></>
                : 'You have not punched in today'}
            </span>
          </div>
          {!isDone && (
            <Link href="/attendance">
              <button className={`btn ${isPunchedIn ? 'btn-secondary' : 'btn-primary'}`} style={{ fontSize: 12, padding: '6px 14px' }}>
                {isPunchedIn ? 'Punch Out' : 'Punch In Now'}
              </button>
            </Link>
          )}
        </div>
      </motion.div>

      {/* Personal stats */}
      <motion.div className="grid-stats" variants={staggerContainer} initial="hidden" animate="visible" style={{ marginBottom: 20 }}>
        {[
          { label: 'Pending Tasks', value: pendingTasks.length, icon: CheckSquare, color: '#7c3aed', bg: 'rgba(124,58,237,0.1)', href: '/tasks' },
          { label: 'Done This Week', value: tasks.filter((t: any) => t.status === 'DONE').length, icon: CheckCircle, color: '#16a34a', bg: 'rgba(22,163,74,0.1)', href: '/tasks' },
          { label: 'Upcoming Events', value: events.length, icon: Calendar, color: '#2563eb', bg: 'rgba(37,99,235,0.1)', href: '/calendar' },
          { label: 'Urgent Tasks', value: tasks.filter((t: any) => t.priority === 'URGENT' && t.status !== 'DONE').length, icon: AlertCircle, color: '#ef4444', bg: 'rgba(239,68,68,0.1)', href: '/tasks' },
        ].map((s, i) => (
          <motion.div key={s.label} variants={fadeUp} custom={i}>
            <Link href={s.href} style={{ textDecoration: 'none' }}>
              <div className="stat-card" style={{ color: s.color, cursor: 'pointer' }}>
                <div className="stat-icon" style={{ background: s.bg }}><s.icon size={22} color={s.color} /></div>
                <div>
                  <div className="stat-label">{s.label}</div>
                  <div className="stat-value">{s.value}</div>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid-2" style={{ gap: 20 }}>
        {/* My Tasks */}
        <Card>
          <CardHeader>
            <CardTitle>My Tasks</CardTitle>
            <Link href="/tasks"><Button variant="ghost" size="sm" style={{ gap: 4, fontSize: 12 }}>View all <ChevronRight size={13} /></Button></Link>
          </CardHeader>
          <CardContent>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {pendingTasks.length === 0 && (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                  <CheckCircle size={24} style={{ margin: '0 auto 8px', color: '#16a34a' }} />
                  All caught up! No pending tasks.
                </div>
              )}
              {pendingTasks.slice(0, 6).map((task: any) => (
                <div key={task.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--bg-border)' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: PRIORITY_COLORS[task.priority] || '#6b7280', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task.title}</div>
                    {task.dueDate && (
                      <div style={{ fontSize: 11, color: new Date(task.dueDate) < new Date() ? 'var(--danger)' : 'var(--text-muted)', marginTop: 2 }}>
                        Due {format(new Date(task.dueDate), 'dd MMM')}
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 10, fontWeight: 700, background: `${PRIORITY_COLORS[task.priority]}18`, color: PRIORITY_COLORS[task.priority] }}>
                    {task.priority}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming events */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Events</CardTitle>
            <Link href="/calendar"><Button variant="ghost" size="sm" style={{ gap: 4, fontSize: 12 }}>View all <ChevronRight size={13} /></Button></Link>
          </CardHeader>
          <CardContent>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {events.length === 0 && (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>No upcoming events this week.</div>
              )}
              {events.slice(0, 6).map((ev: any) => (
                <div key={ev.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--bg-border)' }}>
                  <div style={{ width: 38, textAlign: 'center', flexShrink: 0 }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--accent)', lineHeight: 1 }}>{format(new Date(ev.startDate), 'd')}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>{format(new Date(ev.startDate), 'MMM')}</div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{ev.title}</div>
                    {!ev.allDay && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{format(new Date(ev.startDate), 'hh:mm a')}</div>}
                    {ev.location && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ev.location}</div>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}

/* ══════════════ ADMIN/MANAGER DASHBOARD ══════════════ */
function AdminDashboard() {
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: async () => { const { data } = await api.get('/analytics/overview'); return data.data; },
  });
  const { data: revenueRaw } = useQuery({
    queryKey: ['analytics-revenue'],
    queryFn: async () => { const { data } = await api.get('/analytics/revenue'); return data.data; },
  });
  const { data: pipelineRaw } = useQuery({
    queryKey: ['analytics-pipeline'],
    queryFn: async () => { const { data } = await api.get('/analytics/pipeline'); return data.data; },
  });
  const { data: dealsRaw } = useQuery({
    queryKey: ['top-deals'],
    queryFn: async () => { const { data } = await api.get('/deals', { params: { limit: 5 } }); return data.data; },
  });
  const { data: activitiesRaw } = useQuery({
    queryKey: ['recent-activities'],
    queryFn: async () => { const { data } = await api.get('/activities', { params: { limit: 5 } }); return data.data; },
  });

  const revenueData = (revenueRaw || []).map((r: any) => ({ month: MONTH_NAMES[r.month - 1], revenue: r.revenue }));
  const totalPipelineCount = (pipelineRaw || []).reduce((s: number, d: any) => s + d.count, 0) || 1;
  const pipelineData = (pipelineRaw || []).filter((d: any) => d.count > 0).map((d: any) => ({
    name: d.stage.replace('_', ' '), value: Math.round((d.count / totalPipelineCount) * 100), color: STAGE_COLORS[d.stage] || '#6b7280',
  }));
  const topDeals = [...(dealsRaw || [])].sort((a: any, b: any) => b.value - a.value).slice(0, 4).map((d: any) => ({
    name: d.company?.name || d.title, stage: d.stage.replace('_', ' '), value: d.value, probability: d.probability, id: d.id,
  }));
  const recentActivities = (activitiesRaw || []).slice(0, 5).map((a: any) => ({
    action: `${a.action} ${a.entity}`, detail: a.details || `Record: ${a.entityId?.slice(0, 8)}`,
    time: formatRelativeTime(a.createdAt), color: ACTIVITY_COLORS[a.action] || 'var(--accent)',
  }));

  const stats = [
    { label: 'Total Revenue', value: formatCurrency(analytics?.totalRevenue || 0), icon: DollarSign, color: '#16a34a', bg: 'rgba(22,163,74,0.12)', change: '+18.2%', up: true },
    { label: 'Total Clients', value: analytics?.totalClients || 0, icon: Building2, color: '#7c3aed', bg: 'rgba(124,58,237,0.12)', change: '+4 this month', up: true },
    { label: 'Active Deals', value: analytics?.totalDeals || 0, icon: Activity, color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', change: '₹12.4L pipeline', up: true },
    { label: 'Outstanding', value: formatCurrency(analytics?.outstandingInvoices || 0), icon: CreditCard, color: '#ef4444', bg: 'rgba(239,68,68,0.12)', change: '3 overdue', up: false },
  ];

  return (
    <div>
      <motion.div className="page-header" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={22} style={{ color: 'var(--accent)' }} /> Dashboard
          </h1>
          <p className="page-subtitle">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/leads/new"><Button variant="secondary" size="sm"><Plus size={13} /> New Lead</Button></Link>
          <Link href="/quotes/new"><Button variant="primary" size="sm"><Plus size={13} /> New Quote</Button></Link>
        </div>
      </motion.div>

      <motion.div className="grid-stats" variants={staggerContainer} initial="hidden" animate="visible">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} variants={fadeUp} custom={i}>
            <div className="stat-card" style={{ color: stat.color }}>
              <div style={{ position: 'absolute', top: 0, right: 0, width: 80, height: 80, borderRadius: '0 var(--radius-lg) 0 80px', background: stat.bg, opacity: 0.6 }} />
              <div className="stat-icon" style={{ background: stat.bg }}><stat.icon size={22} color={stat.color} /></div>
              <div style={{ flex: 1 }}>
                <div className="stat-label">{stat.label}</div>
                {isLoading ? <div className="skeleton" style={{ height: 28, width: 100, marginTop: 6 }} /> : (
                  <motion.div className="stat-value" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.08 + 0.2, type: 'spring', stiffness: 200 }}>
                    {stat.value}
                  </motion.div>
                )}
                <div className={`stat-change ${stat.up ? 'up' : 'down'}`}>
                  {stat.up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{stat.change}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <motion.div className="grid-2" style={{ marginTop: 20 }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.35 }}>
        <Card>
          <CardHeader>
            <div><CardTitle>Revenue Overview</CardTitle><p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Last 6 months</p></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>{formatCurrency(analytics?.totalRevenue || 0)}</span>
              <Badge variant="green" style={{ fontSize: 10 }}><TrendingUp size={10} /> YTD</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={revenueData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v/1000}k`} />
                <ReTooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="revenue" stroke="#7c3aed" strokeWidth={2.5} fill="url(#revenueGrad)" dot={{ fill: '#7c3aed', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, fill: '#7c3aed' }} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div><CardTitle>Pipeline Distribution</CardTitle><p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Win rate: <span style={{ color: 'var(--success)', fontWeight: 700 }}>{analytics?.winRate || 0}%</span></p></div>
          </CardHeader>
          <CardContent>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <ResponsiveContainer width={150} height={150}>
                <PieChart>
                  <Pie data={pipelineData} cx="50%" cy="50%" innerRadius={42} outerRadius={68} paddingAngle={3} dataKey="value">
                    {pipelineData.map((entry: any, index: number) => <Cell key={index} fill={entry.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {pipelineData.map((d: any, i: number) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)', flex: 1 }}>{d.name}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{d.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div className="grid-2" style={{ marginTop: 20 }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.35 }}>
        <Card>
          <CardHeader>
            <CardTitle>Top Deals</CardTitle>
            <Link href="/deals"><Button variant="ghost" size="sm" style={{ gap: 4, fontSize: 12 }}>View all <ChevronRight size={13} /></Button></Link>
          </CardHeader>
          <CardContent>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {topDeals.length === 0 && <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>No deals yet</div>}
              {topDeals.map((deal, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.55 + i * 0.07 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <Avatar name={deal.name} size="xs" />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{deal.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{deal.stage}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{formatCurrency(deal.value)}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{deal.probability}% likely</div>
                    </div>
                  </div>
                  <Progress value={deal.probability} />
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <Link href="/audit"><Button variant="ghost" size="sm" style={{ gap: 4, fontSize: 12 }}>View all <ChevronRight size={13} /></Button></Link>
          </CardHeader>
          <CardContent>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {recentActivities.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>No recent activity</div>
              ) : recentActivities.map((act: any, i: number) => (
                <motion.div key={i} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.55 + i * 0.07 }}
                  style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: i < recentActivities.length - 1 ? '1px solid var(--bg-border)' : 'none', position: 'relative' }}>
                  <div style={{ width: 30, height: 30, borderRadius: '50%', background: `${act.color}18`, border: `1px solid ${act.color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                    <Activity size={13} color={act.color} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{act.action}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{act.detail}</div>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>{act.time}</div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div style={{ marginTop: 20 }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65, duration: 0.35 }}>
        <Card>
          <CardHeader>
            <div><CardTitle>Monthly Revenue</CardTitle><p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Revenue by month (current year)</p></div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={revenueData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v/1000}k`} />
                <ReTooltip content={<ChartTooltip />} cursor={{ fill: 'var(--accent-light)' }} />
                <Bar dataKey="revenue" radius={[6, 6, 0, 0]} fill="#7c3aed" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

/* ══════════════ ROOT DASHBOARD ══════════════ */
export default function DashboardPage() {
  const { user } = useAuth();
  if (!user) return null;
  return user.role === 'STAFF' || user.role === 'VIEW'
    ? <StaffDashboard />
    : <AdminDashboard />;
}
