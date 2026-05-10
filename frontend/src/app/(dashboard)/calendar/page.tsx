'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plus, Calendar, Clock, MapPin, Trash2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isToday, isSameDay } from 'date-fns';

export default function CalendarPage() {
  const queryClient = useQueryClient();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showModal, setShowModal] = useState(false);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [form, setForm] = useState({ title: '', description: '', startDate: '', endDate: '', allDay: true, location: '' });

  const start = startOfMonth(currentMonth);
  const end = endOfMonth(currentMonth);

  const { data: events, isLoading } = useQuery({
    queryKey: ['calendar', format(currentMonth, 'yyyy-MM')],
    queryFn: async () => {
      const { data } = await api.get('/calendar', {
        params: { start: start.toISOString(), end: end.toISOString() },
      });
      return data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (body: any) => api.post('/calendar', body),
    onSuccess: () => {
      toast.success('Event created');
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      setShowModal(false);
      setForm({ title: '', description: '', startDate: '', endDate: '', allDay: true, location: '' });
    },
    onError: () => toast.error('Failed to create event'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/calendar/${id}`),
    onSuccess: () => {
      toast.success('Event deleted');
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
    onError: () => toast.error('Failed to delete event'),
  });

  const days = eachDayOfInterval({ start, end });
  const startPad = getDay(start);

  const openCreateForDay = (day: Date) => {
    setSelectedDay(day);
    setForm({ ...form, startDate: format(day, 'yyyy-MM-dd'), endDate: '' });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      ...form,
      startDate: new Date(form.startDate).toISOString(),
      endDate: form.endDate ? new Date(form.endDate).toISOString() : undefined,
    });
  };

  const getEventsForDay = (day: Date) => events?.filter((e: any) => isSameDay(new Date(e.startDate), day)) || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Calendar</h1>
          <p className="page-subtitle">Schedule meetings and track events.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> New Event</button>
      </div>

      {/* Month Navigation */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px' }}>
          <button className="btn btn-secondary" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}>‹ Prev</button>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>{format(currentMonth, 'MMMM yyyy')}</h2>
          <button className="btn btn-secondary" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}>Next ›</button>
        </div>

        {/* Calendar Grid */}
        <div style={{ padding: '0 16px 16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1, background: 'var(--bg-border)', borderRadius: 8, overflow: 'hidden' }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} style={{ background: 'var(--bg-elevated)', textAlign: 'center', padding: '10px 0', fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{d}</div>
            ))}
            {Array.from({ length: startPad }).map((_, i) => (
              <div key={`pad-${i}`} style={{ background: 'var(--bg-surface)', minHeight: 100 }} />
            ))}
            {days.map((day) => {
              const dayEvents = getEventsForDay(day);
              return (
                <div
                  key={day.toISOString()}
                  onClick={() => openCreateForDay(day)}
                  style={{
                    background: isToday(day) ? 'rgba(99,102,241,0.12)' : 'var(--bg-surface)',
                    minHeight: 100, padding: 8, cursor: 'pointer',
                    border: isToday(day) ? '1px solid rgba(99,102,241,0.4)' : 'none',
                    transition: 'background 0.15s',
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: isToday(day) ? 700 : 500, color: isToday(day) ? 'var(--accent)' : 'var(--text-primary)', marginBottom: 4 }}>
                    {format(day, 'd')}
                  </div>
                  {dayEvents.slice(0, 3).map((ev: any) => (
                    <div key={ev.id} onClick={(e) => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--accent)', borderRadius: 4, padding: '2px 6px', marginBottom: 2, fontSize: 11, color: '#fff' }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{ev.title}</span>
                      <button onClick={() => deleteMutation.mutate(ev.id)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', padding: 0, fontSize: 12 }}>✕</button>
                    </div>
                  ))}
                  {dayEvents.length > 3 && <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>+{dayEvents.length - 3} more</div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Upcoming Events */}
      <div className="card">
        <div className="card-header"><h3 className="card-title">Upcoming Events</h3></div>
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : (
          <div style={{ padding: '0 20px 20px' }}>
            {events?.length === 0 && <div className="empty-state"><Calendar size={32} /><p>No events this month</p></div>}
            {events?.map((ev: any) => (
              <div key={ev.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 0', borderBottom: '1px solid var(--bg-border)' }}>
                <div style={{ width: 48, height: 48, background: 'var(--accent-light)', borderRadius: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--accent)', lineHeight: 1 }}>{format(new Date(ev.startDate), 'd')}</div>
                  <div style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{format(new Date(ev.startDate), 'MMM')}</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{ev.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 12, marginTop: 2 }}>
                    {!ev.allDay && <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><Clock size={11} />{format(new Date(ev.startDate), 'h:mm a')}</span>}
                    {ev.location && <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><MapPin size={11} />{ev.location}</span>}
                  </div>
                </div>
                <button className="btn btn-icon btn-secondary" onClick={() => deleteMutation.mutate(ev.id)} title="Delete"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Event</h3>
              <button className="btn btn-icon btn-secondary" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input className="form-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Meeting with client..." />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Start Date *</label>
                    <input className="form-input" type={form.allDay ? 'date' : 'datetime-local'} required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input className="form-input" type={form.allDay ? 'date' : 'datetime-local'} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input className="form-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Office / Google Meet..." />
                  </div>
                  <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', paddingBottom: 8 }}>
                      <input type="checkbox" checked={form.allDay} onChange={(e) => setForm({ ...form, allDay: e.target.checked })} />
                      <span className="form-label" style={{ margin: 0 }}>All Day</span>
                    </label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>Create Event</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
