'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Building2, Calendar, CheckSquare, Edit2,
  Trash2, Save, X, Plus, Flag, User, CheckCircle2,
  Clock, Circle, AlertCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import ConfirmDialog from '@/components/ConfirmDialog';

const PRIORITY_BADGE: Record<string, string> = {
  URGENT: 'badge-red', HIGH: 'badge-yellow', NORMAL: 'badge-blue', LOW: 'badge-indigo',
};
const STATUS_ICON: Record<string, React.ReactNode> = {
  TO_DO: <Circle size={13} style={{ color: '#6b7280' }} />,
  IN_PROGRESS: <Clock size={13} style={{ color: '#2563eb' }} />,
  DONE: <CheckCircle2 size={13} style={{ color: '#16a34a' }} />,
  OVERDUE: <AlertCircle size={13} style={{ color: '#dc2626' }} />,
};
const STATUS_LABEL: Record<string, string> = {
  TO_DO: 'To Do', IN_PROGRESS: 'In Progress', DONE: 'Done', OVERDUE: 'Overdue',
};

export default function ProjectDetailPage() {
  const { name } = useParams<{ name: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', priority: 'NORMAL', dueDate: '', assignedToId: '' });

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', name],
    queryFn: async () => {
      const { data } = await api.get(`/projects/${name}`);
      return data.data;
    },
    enabled: !!name,
  });

  const { data: companies } = useQuery({
    queryKey: ['companies-select'],
    queryFn: async () => { const { data } = await api.get('/companies'); return data.data; },
  });

  const { data: users } = useQuery({
    queryKey: ['users-select'],
    queryFn: async () => { const { data } = await api.get('/users'); return data.data; },
  });

  useEffect(() => {
    if (project) {
      setForm({
        name: project.name,
        description: project.description || '',
        companyId: project.companyId || '',
        startDate: project.startDate ? project.startDate.slice(0, 10) : '',
        endDate: project.endDate ? project.endDate.slice(0, 10) : '',
        status: project.status || 'ACTIVE',
        completion: project.completion ?? 0,
      });
    }
  }, [project]);

  const updateMutation = useMutation({
    mutationFn: (body: any) => api.put(`/projects/${project.id}`, body),
    onSuccess: (res) => {
      toast.success('Project updated');
      qc.invalidateQueries({ queryKey: ['projects'] });
      const slug = res.data.data.slug || name;
      setEditing(false);
      if (slug !== name) router.replace(`/projects/${slug}`);
      else qc.invalidateQueries({ queryKey: ['project', name] });
    },
    onError: () => toast.error('Failed to update project'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/projects/${project.id}`),
    onSuccess: () => {
      toast.success('Project deleted');
      qc.invalidateQueries({ queryKey: ['projects'] });
      router.push('/projects');
    },
    onError: () => toast.error('Failed to delete project'),
  });

  const addTaskMutation = useMutation({
    mutationFn: (body: any) => api.post('/tasks', body),
    onSuccess: () => {
      toast.success('Task added');
      qc.invalidateQueries({ queryKey: ['project', name] });
      setShowTaskModal(false);
      setTaskForm({ title: '', description: '', priority: 'NORMAL', dueDate: '', assignedToId: '' });
    },
    onError: () => toast.error('Failed to add task'),
  });

  const updateTaskStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/tasks/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project', name] }),
  });

  if (isLoading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
      <div className="spinner" />
    </div>
  );

  if (!project) return (
    <div className="empty-state">
      <CheckSquare size={40} />
      <p>Project not found.</p>
      <Link href="/projects" className="btn btn-primary">Back to Projects</Link>
    </div>
  );

  const tasks = project.tasks || [];
  const done = tasks.filter((t: any) => t.status === 'DONE').length;
  const completion = tasks.length ? Math.round((done / tasks.length) * 100) : (project.completion ?? 0);

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn btn-icon btn-secondary" onClick={() => router.back()}>
            <ArrowLeft size={16} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className="avatar" style={{ width: 48, height: 48, fontSize: 20, background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>
              <CheckSquare size={22} color="#fff" />
            </div>
            <div>
              <h1 className="page-title" style={{ marginBottom: 2 }}>{project.name}</h1>
              <p className="page-subtitle" style={{ margin: 0 }}>
                {project.company?.name || 'No client'} · {tasks.length} tasks · {completion}% complete
              </p>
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
              <button className="btn btn-danger" onClick={() => setConfirmDelete(true)}><Trash2 size={14} /> Delete</button>
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20 }}>
        {/* Main */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Details card */}
          <div className="card">
            <div className="card-header"><h3 className="card-title">Project Details</h3></div>
            <div style={{ padding: '20px 24px' }}>
              {editing ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Project Name *</label>
                      <input className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select className="form-input form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                        {['ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'].map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Client</label>
                    <select className="form-input form-select" value={form.companyId} onChange={e => setForm({ ...form, companyId: e.target.value })}>
                      <option value="">No Client</option>
                      {companies?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="form-input" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Start Date</label>
                      <input className="form-input" type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">End Date</label>
                      <input className="form-input" type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} />
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {project.description && (
                    <p style={{ color: 'var(--text-secondary)', margin: 0, lineHeight: 1.7 }}>{project.description}</p>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                    {[
                      { label: 'Status', value: project.status?.replace('_', ' ') || 'ACTIVE' },
                      { label: 'Client', value: project.company?.name },
                      { label: 'Start Date', value: project.startDate ? format(new Date(project.startDate), 'dd MMM yyyy') : null },
                      { label: 'End Date', value: project.endDate ? format(new Date(project.endDate), 'dd MMM yyyy') : null },
                    ].map(({ label, value }) => (
                      <div key={label}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{label}</div>
                        <div style={{ fontWeight: 500 }}>{value || <span style={{ color: 'var(--text-muted)' }}>—</span>}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Progress */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Progress</h3>
              <span style={{ fontSize: 22, fontWeight: 800, color: completion === 100 ? '#16a34a' : 'var(--text-primary)' }}>{completion}%</span>
            </div>
            <div style={{ padding: '0 24px 20px' }}>
              <div style={{ height: 8, borderRadius: 4, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: 4, transition: 'width 0.4s ease',
                  width: `${completion}%`,
                  background: completion === 100 ? '#16a34a' : 'linear-gradient(90deg, #2563eb, #7c3aed)',
                }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}>
                <span>{done} of {tasks.length} tasks done</span>
                <span>{tasks.length - done} remaining</span>
              </div>
            </div>
          </div>

          {/* Tasks */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Tasks <span style={{ marginLeft: 6, fontSize: 12, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>{tasks.length}</span></h3>
              <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>
                <Plus size={13} /> Add Task
              </button>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Assigned To</th>
                    <th>Due Date</th>
                    <th>Priority</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((t: any) => (
                    <tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => t.slug && router.push(`/tasks/${t.slug}`)}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {STATUS_ICON[t.status] || <Circle size={13} />}
                          <span style={{ fontWeight: 500 }}>{t.title}</span>
                        </div>
                      </td>
                      <td>
                        {t.assignedTo ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div className="avatar" style={{ width: 22, height: 22, fontSize: 10 }}>{t.assignedTo.name.charAt(0)}</div>
                            {t.assignedTo.name}
                          </div>
                        ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td style={{ fontSize: 12, color: t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'DONE' ? '#dc2626' : 'var(--text-secondary)' }}>
                        {t.dueDate ? format(new Date(t.dueDate), 'dd MMM yyyy') : '—'}
                      </td>
                      <td><span className={`badge ${PRIORITY_BADGE[t.priority] || 'badge-blue'}`} style={{ fontSize: 10 }}>{t.priority}</span></td>
                      <td onClick={e => e.stopPropagation()}>
                        <select
                          className="form-input form-select"
                          style={{ padding: '2px 8px', fontSize: 12, width: 'auto' }}
                          value={t.status}
                          onChange={e => updateTaskStatus.mutate({ id: t.id, status: e.target.value })}
                        >
                          {['TO_DO', 'IN_PROGRESS', 'DONE', 'OVERDUE'].map(s => (
                            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                  {!tasks.length && (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No tasks yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Stats */}
          <div className="card">
            <div className="card-header"><h3 className="card-title">Summary</h3></div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Total Tasks', value: tasks.length, color: '#7c3aed' },
                { label: 'Completed', value: done, color: '#16a34a' },
                { label: 'In Progress', value: tasks.filter((t: any) => t.status === 'IN_PROGRESS').length, color: '#2563eb' },
                { label: 'Overdue', value: tasks.filter((t: any) => t.status === 'OVERDUE').length, color: '#dc2626' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                  <span style={{ fontWeight: 700, color }}>{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Company */}
          {project.company && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Client</h3></div>
              <div style={{ padding: '16px 20px' }}>
                <Link
                  href={`/companies/${project.company.slug || project.company.id}`}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'var(--text-primary)' }}
                >
                  <div className="avatar" style={{ width: 36, height: 36, fontSize: 14, background: 'linear-gradient(135deg, #2563eb, #4f46e5)' }}>
                    {project.company.name.charAt(0)}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600 }}>{project.company.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
                      <Building2 size={10} /> View Profile →
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          )}

          {/* Meta */}
          <div className="card">
            <div className="card-header"><h3 className="card-title">Info</h3></div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Created', value: new Date(project.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) },
                { label: 'Updated', value: new Date(project.updatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) },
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

      {/* Add Task Modal */}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Task to {project.name}</h3>
              <button className="btn btn-icon btn-secondary" onClick={() => setShowTaskModal(false)}><X size={14} /></button>
            </div>
            <form onSubmit={e => { e.preventDefault(); addTaskMutation.mutate({ ...taskForm, projectId: project.id }); }}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input className="form-input" required value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} placeholder="Task title" />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" rows={2} value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-input form-select" value={taskForm.priority} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })}>
                      {['URGENT', 'HIGH', 'NORMAL', 'LOW'].map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input className="form-input" type="date" value={taskForm.dueDate} onChange={e => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Assign To</label>
                  <select className="form-input form-select" value={taskForm.assignedToId} onChange={e => setTaskForm({ ...taskForm, assignedToId: e.target.value })}>
                    <option value="">Unassigned</option>
                    {users?.map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={addTaskMutation.isPending}>
                  {addTaskMutation.isPending ? 'Adding…' : 'Add Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete Project"
        message={`Delete "${project.name}"? All associated tasks will also be deleted.`}
        confirmLabel="Delete"
        onConfirm={() => deleteMutation.mutate()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
