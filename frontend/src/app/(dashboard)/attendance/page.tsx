'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, LogIn, LogOut, Calendar, CheckCircle, AlertCircle, Wifi, Users, TrendingUp } from 'lucide-react';
import { format, differenceInMinutes } from 'date-fns';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';

const STATUS_COLORS: Record<string, string> = {
  PRESENT:  '#16a34a',
  LATE:     '#f59e0b',
  HALF_DAY: '#3b82f6',
  ABSENT:   '#ef4444',
};

const STATUS_LABELS: Record<string, string> = {
  PRESENT:  'Present',
  LATE:     'Late Arrival',
  HALF_DAY: 'Half Day',
  ABSENT:   'Absent',
};

function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

function LiveTimer({ since }: { since: string }) {
  const [mins, setMins] = useState(() => differenceInMinutes(new Date(), new Date(since)));
  useEffect(() => {
    const t = setInterval(() => setMins(differenceInMinutes(new Date(), new Date(since))), 30000);
    return () => clearInterval(t);
  }, [since]);
  return <span>{formatDuration(mins)}</span>;
}

export default function AttendancePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [tab, setTab] = useState<'my' | 'team'>('my');

  // Today's record
  const { data: todayData, isLoading: todayLoading } = useQuery({
    queryKey: ['attendance-today'],
    queryFn: async () => { const { data } = await api.get('/attendance/today'); return data.data; },
    refetchInterval: 60000,
  });

  // My history
  const { data: historyData } = useQuery({
    queryKey: ['attendance-my', selectedMonth, selectedYear],
    queryFn: async () => {
      const { data } = await api.get('/attendance/my', { params: { month: selectedMonth, year: selectedYear } });
      return data;
    },
  });

  // Team report (admin/manager only)
  const { data: reportData } = useQuery({
    queryKey: ['attendance-report', selectedMonth, selectedYear],
    queryFn: async () => {
      const { data } = await api.get('/attendance/report', { params: { month: selectedMonth, year: selectedYear } });
      return data.data;
    },
    enabled: isAdminOrManager && tab === 'team',
  });

  const punchInMutation = useMutation({
    mutationFn: () => api.post('/attendance/punch-in'),
    onSuccess: () => {
      toast.success('Punched in successfully!');
      qc.invalidateQueries({ queryKey: ['attendance-today'] });
      qc.invalidateQueries({ queryKey: ['attendance-my'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to punch in'),
  });

  const punchOutMutation = useMutation({
    mutationFn: () => api.post('/attendance/punch-out'),
    onSuccess: () => {
      toast.success('Punched out. Have a great evening!');
      qc.invalidateQueries({ queryKey: ['attendance-today'] });
      qc.invalidateQueries({ queryKey: ['attendance-my'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to punch out'),
  });

  const today = todayData;
  const isPunchedIn = !!today && !today.punchOut;
  const isDone = !!today?.punchOut;

  const history = historyData?.data || [];
  const totalHoursMonth = history.reduce((s: number, r: any) => s + (r.hoursWorked || 0), 0);
  const presentDays = history.filter((r: any) => ['PRESENT', 'LATE'].includes(r.status)).length;

  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">
            {format(new Date(), 'EEEE, dd MMMM yyyy')} · {user?.name}
          </p>
        </div>
        {isAdminOrManager && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className={`btn ${tab === 'my' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('my')}>
              My Attendance
            </button>
            <button className={`btn ${tab === 'team' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('team')}>
              <Users size={14} /> Team Report
            </button>
          </div>
        )}
      </div>

      {/* ── Today's Card ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ padding: '28px 28px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 24 }}>
            {/* Status display */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{
                width: 72, height: 72, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: isDone ? 'rgba(22,163,74,0.1)' : isPunchedIn ? 'rgba(245,158,11,0.1)' : 'var(--bg-elevated)',
                border: `2px solid ${isDone ? '#16a34a' : isPunchedIn ? '#f59e0b' : 'var(--bg-border)'}`,
              }}>
                <Clock size={28} color={isDone ? '#16a34a' : isPunchedIn ? '#f59e0b' : 'var(--text-muted)'} />
              </div>
              <div>
                <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
                  {todayLoading ? '-' : isDone ? 'Day Complete' : isPunchedIn ? 'Working Now' : 'Not Punched In'}
                </div>
                {today && (
                  <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <LogIn size={13} style={{ color: '#16a34a' }} />
                      Punch In: <strong>{format(new Date(today.punchIn), 'hh:mm a')}</strong>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-elevated)', padding: '1px 6px', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
                        <Wifi size={10} /> {today.punchInIp}
                      </span>
                    </div>
                    {today.punchOut && (
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <LogOut size={13} style={{ color: '#ef4444' }} />
                        Punch Out: <strong>{format(new Date(today.punchOut), 'hh:mm a')}</strong>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-elevated)', padding: '1px 6px', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
                          <Wifi size={10} /> {today.punchOutIp}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Hours & Status */}
            <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
              {today && (
                <>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.04em' }}>
                      {isDone
                        ? `${today.hoursWorked?.toFixed(1)}h`
                        : isPunchedIn ? <LiveTimer since={today.punchIn} /> : '-'}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {isDone ? 'Total Hours' : 'Time Elapsed'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700, background: `${STATUS_COLORS[today.status]}18`, color: STATUS_COLORS[today.status], border: `1px solid ${STATUS_COLORS[today.status]}40` }}>
                      {today.status === 'PRESENT' ? <CheckCircle size={12} /> : <AlertCircle size={12} />}
                      {STATUS_LABELS[today.status]}
                    </div>
                  </div>
                </>
              )}

              {/* Punch button */}
              {!isDone && (
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className={`btn ${isPunchedIn ? 'btn-danger' : 'btn-primary'}`}
                  style={{ padding: '12px 28px', fontSize: 15, fontWeight: 700, gap: 8 }}
                  onClick={() => isPunchedIn ? punchOutMutation.mutate() : punchInMutation.mutate()}
                  disabled={punchInMutation.isPending || punchOutMutation.isPending}
                >
                  {isPunchedIn ? <LogOut size={18} /> : <LogIn size={18} />}
                  {isPunchedIn ? 'Punch Out' : 'Punch In'}
                </motion.button>
              )}
              {isDone && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#16a34a', fontWeight: 600, fontSize: 14 }}>
                  <CheckCircle size={18} /> Attendance complete
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Month selector ── */}
      <div className="attendance-filters">
        <select className="form-input form-select"
          value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))}>
          {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
        </select>
        <select className="form-input form-select"
          value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))}>
          {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {/* ── My Attendance Tab ── */}
      {tab === 'my' && (
        <div>
          {/* Month summary cards */}
          <div className="grid-stats" style={{ marginBottom: 20 }}>
            {[
              { label: 'Days Present', value: presentDays, color: '#16a34a', bg: 'rgba(22,163,74,0.1)' },
              { label: 'Total Days Logged', value: history.length, color: '#7c3aed', bg: 'rgba(124,58,237,0.1)' },
              { label: 'Hours This Month', value: `${totalHoursMonth.toFixed(1)}h`, color: '#2563eb', bg: 'rgba(37,99,235,0.1)' },
              { label: 'Late Arrivals', value: history.filter((r: any) => r.status === 'LATE').length, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
            ].map((s, i) => (
              <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                <div className="stat-card" style={{ color: s.color }}>
                  <div className="stat-icon" style={{ background: s.bg }}>
                    <TrendingUp size={18} color={s.color} />
                  </div>
                  <div>
                    <div className="stat-label">{s.label}</div>
                    <div className="stat-value">{s.value}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* History table */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Attendance History - {months[selectedMonth - 1]} {selectedYear}</h3>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Day</th>
                    <th>Punch In</th>
                    <th>Punch Out</th>
                    <th>Hours</th>
                    <th>IP Address</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((r: any) => (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 600 }}>{format(new Date(r.date), 'dd MMM yyyy')}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{format(new Date(r.date), 'EEEE')}</td>
                      <td>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#16a34a', fontWeight: 600 }}>
                          <LogIn size={12} />{format(new Date(r.punchIn), 'hh:mm a')}
                        </span>
                      </td>
                      <td>
                        {r.punchOut ? (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#ef4444', fontWeight: 600 }}>
                            <LogOut size={12} />{format(new Date(r.punchOut), 'hh:mm a')}
                          </span>
                        ) : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Still working</span>}
                      </td>
                      <td style={{ fontWeight: 600 }}>{r.hoursWorked ? `${r.hoursWorked.toFixed(1)}h` : '-'}</td>
                      <td>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-elevated)', padding: '2px 7px', borderRadius: 4, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Wifi size={10} />{r.punchInIp || '-'}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 12, background: `${STATUS_COLORS[r.status]}18`, color: STATUS_COLORS[r.status], border: `1px solid ${STATUS_COLORS[r.status]}30` }}>
                          {STATUS_LABELS[r.status]}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!history.length && (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>No attendance records for this month.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Team Report Tab (Admin/Manager) ── */}
      {tab === 'team' && isAdminOrManager && (
        <div>
          {/* Summary per user */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header">
              <h3 className="card-title">Team Summary - {months[selectedMonth - 1]} {selectedYear}</h3>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Role</th>
                    <th>Days Logged</th>
                    <th>Present</th>
                    <th>Late</th>
                    <th>Half Day</th>
                    <th>Total Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData?.summary?.map((u: any) => (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>
                            {u.name.charAt(0)}
                          </div>
                          <span style={{ fontWeight: 600 }}>{u.name}</span>
                        </div>
                      </td>
                      <td><span className="badge badge-indigo" style={{ fontSize: 10 }}>{u.role}</span></td>
                      <td style={{ fontWeight: 600 }}>{u.totalDays}</td>
                      <td><span style={{ color: '#16a34a', fontWeight: 700 }}>{u.present}</span></td>
                      <td><span style={{ color: '#f59e0b', fontWeight: 700 }}>{u.late}</span></td>
                      <td><span style={{ color: '#3b82f6', fontWeight: 700 }}>{u.halfDay}</span></td>
                      <td style={{ fontWeight: 700 }}>{u.totalHours}h</td>
                    </tr>
                  ))}
                  {!reportData?.summary?.length && (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>No records found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detailed records */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Detailed Records</h3>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Date</th>
                    <th>Punch In</th>
                    <th>Punch Out</th>
                    <th>Hours</th>
                    <th>IP (In)</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData?.records?.map((r: any) => (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 600 }}>{r.user?.name}</td>
                      <td>{format(new Date(r.date), 'dd MMM')}</td>
                      <td style={{ color: '#16a34a', fontWeight: 600 }}>{format(new Date(r.punchIn), 'hh:mm a')}</td>
                      <td style={{ color: '#ef4444', fontWeight: 600 }}>{r.punchOut ? format(new Date(r.punchOut), 'hh:mm a') : <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: 12 }}>Active</span>}</td>
                      <td>{r.hoursWorked ? `${r.hoursWorked.toFixed(1)}h` : '-'}</td>
                      <td><span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{r.punchInIp || '-'}</span></td>
                      <td>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 12, background: `${STATUS_COLORS[r.status]}18`, color: STATUS_COLORS[r.status], border: `1px solid ${STATUS_COLORS[r.status]}30` }}>
                          {STATUS_LABELS[r.status]}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!reportData?.records?.length && (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>No records this month.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
