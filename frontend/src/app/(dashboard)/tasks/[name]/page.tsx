'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, CheckSquare, Edit2, Trash2, Save, X,
  Calendar, Flag, User, Briefcase, CheckCircle2,
  Clock, Circle, AlertCircle, Building2,
} from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useAuth } from '@/context/AuthContext';

const PRIORITY_COLORS: Record<string, { bg: string; color: string }> = {
  URGENT: { bg: '#fee2e2', color: '#dc2626' },
  HIGH:   { bg: '#fef3c7', color: '#d97706' },
  NORMAL: { bg: '#dbeafe', color: '#2563eb' },
  LOW:    { bg: '#ede9fe', color: '#7c3aed' },
};
const STATUS_CFG: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  TO_DO:       { icon: <Circle size={14} />, color: '#6b7280', label: 'To Do' },
  IN_PROGRESS: { icon: <Clock size={14} />, color: '#2563eb', label: 'In Progress' },
  DONE:        { icon: <CheckCircle2 size={14} />, color: '#16a34a', label: 'Done' },
  OVERDUE:     { icon: <AlertCircle size={14} />, color: '#dc2626', label: 'Overdue' },
};

export default function TaskDetailPage() {
  const { name } = useParams<{ name: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { user } = useAuth();
  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: task, isLoading } = useQuery({
    queryKey: ['task', name],
    queryFn: async () => {
      const { data } = await api.get(`/tasks/${name}`);
      return data.data;
    },
    enabled: !!name,
  });

  const { data: users } = useQuery({
    queryKey: ['users-select'],
    queryFn: async () => { const { data } = await api.get('/users'); return data.data; },
  });

  const { data: companies } = useQuery({
    queryKey: ['companies-select'],
    queryFn: async () => { const { data } = await api.get('/companies'); return data.data; },
  });

  const { data: projects } = useQuery({
    queryKey: ['projects-select'],
    queryFn: async () => { const { data } = await api.get('/projects'); return data.data; },
  });

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title,
        description: task.description || '',
        priority: task.priority,
        status: task.status,
        dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
        assignedToId: task.assignedToId || '',
        companyId: task.companyId || '',
        projectId: task.projectId || '',
      });
    }
  }, [task]);

  const updateMutation = useMutation({
    mutationFn: (body: any) => api.put(`/tasks/${task.id}`, body),
    onSuccess: (res) => {
      toast.success('Task updated');
      qc.invalidateQueries({ queryKey: ['tasks'] });
      const slug = res.data.data.slug || name;
      setEditing(false);
      if (slug !== name) router.replace(`/tasks/${slug}`);
      else qc.invalidateQueries({ queryKey: ['task', name] });
    },
    onError: () => toast.error('Failed to update task'),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => api.patch(`/tasks/${task.id}/status`, { status }),
    onSuccess: () => {
      toast.success('Status updated');
      qc.invalidateQueries({ queryKey: ['task', name] });
      qc.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/tasks/${task.id}`),
    onSuccess: () => {
      toast.success('Task deleted');
      qc.invalidateQueries({ queryKey: ['tasks'] });
      router.push('/tasks');
    },
    onError: () => toast.error('Failed to delete task'),
  });

  if (isLoading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
      <div className="spinner" />
    </div>
  );

  if (!task) return (
    <div className="empty-state">
      <CheckSquare size={40} />
      <p>Task not found.</p>
      <Link href="/tasks" className="btn btn-primary">Back to Tasks</Link>
    </div>
  );

  const statusCfg = STATUS_CFG[task.status] || STATUS_CFG.TO_DO;
  const priorCfg = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.NORMAL;
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE';

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn btn-icon btn-secondary" onClick={() => router.back()}>
            <ArrowLeft size={16} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `${priorCfg.bg}`, border: `2px solid ${priorCfg.color}30` }}>
              <Flag size={20} color={priorCfg.color} />
            </div>
            <div>
              <h1 className="page-title" style={{ marginBottom: 2 }}>{task.title}</h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: statusCfg.color }}>
                  {statusCfg.icon}{statusCfg.label}
                </span>
                <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 10, background: priorCfg.bg, color: priorCfg.color, fontWeight: 700 }}>
                  {task.priority}
                </span>
                {isOverdue && <span style={{ fontSize: 11, color: '#dc2626', fontWeight: 600 }}>· OVERDUE</span>}
              </div>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {editing ? (
            <>
              <button className="btn btn-secondary" onClick={() => setEditing(false)}><X size={14} /> Cancel</button>
              <button className="btn btn-primary" onClick={() => updateMutation.mutate(form)} disabled={updateMutation.isPending}>
                <Save size={14} /> {updateMutation.isPending ? 'Saving…' : 'Save'}
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-secondary" onClick={() => setEditing(true)}><Edit2 size={14} /> Edit</button>
              {isAdminOrManager && (
                <button className="btn btn-danger" onClick={() => setConfirmDelete(true)}><Trash2 size={14} /> Delete</button>
              )}
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20 }}>
        {/* Main */}
        <div className="card">
          <div className="card-header"><h3 className="card-title">Task Details</h3></div>
          <div style={{ padding: '20px 24px' }}>
            {editing ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input className="form-input" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-input form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                      {['URGENT', 'HIGH', 'NORMAL', 'LOW'].map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                      {Object.entries(STATUS_CFG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input className="form-input" type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assign To</label>
                    <select className="form-input form-select" value={form.assignedToId} onChange={e => setForm({ ...form, assignedToId: e.target.value })}>
                      <option value="">Unassigned</option>
                      {users?.map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Project</label>
                    <select className="form-input form-select" value={form.projectId} onChange={e => setForm({ ...form, projectId: e.target.value })}>
                      <option value="">No Project</option>
                      {projects?.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Company</label>
                    <select className="form-input form-select" value={form.companyId} onChange={e => setForm({ ...form, companyId: e.target.value })}>
                      <option value="">No Company</option>
                      {companies?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {task.description ? (
                  <p style={{ color: 'var(--text-secondary)', margin: 0, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{task.description}</p>
                ) : (
                  <p style={{ color: 'var(--text-muted)', margin: 0, fontStyle: 'italic' }}>No description.</p>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  {[
                    {
                      label: 'Due Date',
                      value: task.dueDate ? format(new Date(task.dueDate), 'dd MMM yyyy') : null,
                      color: isOverdue ? '#dc2626' : undefined,
                    },
                    {
                      label: 'Assigned To',
                      value: task.assignedTo?.name,
                    },
                    {
                      label: 'Created By',
                      value: task.createdBy?.name,
                    },
                    {
                      label: 'Project',
                      value: task.project?.name,
                      link: task.project?.slug ? `/projects/${task.project.slug}` : null,
                    },
                  ].map(({ label, value, color, link }: any) => (
                    <div key={label}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{label}</div>
                      {value ? (
                        link ? (
                          <Link href={link} style={{ fontWeight: 500, color: '#2563eb', textDecoration: 'none' }}>{value} →</Link>
                        ) : (
                          <div style={{ fontWeight: 500, color: color || 'var(--text-primary)' }}>{value}</div>
                        )
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Quick status */}
          {!editing && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Update Status</h3></div>
              <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {Object.entries(STATUS_CFG).map(([k, v]) => (
                  <button
                    key={k}
                    className={`btn ${task.status === k ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ justifyContent: 'flex-start', gap: 8, fontSize: 13 }}
                    onClick={() => task.status !== k && statusMutation.mutate(k)}
                    disabled={statusMutation.isPending}
                  >
                    <span style={{ color: task.status === k ? undefined : v.color }}>{v.icon}</span>
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Meta */}
          <div className="card">
            <div className="card-header"><h3 className="card-title">Info</h3></div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Created', value: new Date(task.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) },
                { label: 'Updated', value: new Date(task.updatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                  <span style={{ fontWeight: 500 }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete Task"
        message={`Delete "${task.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() => deleteMutation.mutate()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
