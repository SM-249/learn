'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Search, Plus, CheckSquare, Calendar, Flag, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const PRIORITY_COLORS: Record<string, string> = {
  URGENT: 'badge-red',
  HIGH: 'badge-yellow',
  NORMAL: 'badge-blue',
  LOW: 'badge-indigo',
};

const STATUS_COLORS: Record<string, string> = {
  TO_DO: 'badge-yellow',
  IN_PROGRESS: 'badge-blue',
  DONE: 'badge-green',
  OVERDUE: 'badge-red',
};

export default function TasksPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', priority: 'NORMAL', dueDate: '', assignedToId: '', companyId: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['tasks', statusFilter, priorityFilter],
    queryFn: async () => {
      const { data } = await api.get('/tasks', { params: { status: statusFilter || undefined, priority: priorityFilter || undefined } });
      return data.data;
    },
  });

  const { data: users } = useQuery({
    queryKey: ['users-select'],
    queryFn: async () => {
      const { data } = await api.get('/users');
      return data.data;
    },
  });

  const { data: companies } = useQuery({
    queryKey: ['companies-select'],
    queryFn: async () => {
      const { data } = await api.get('/companies');
      return data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (body: any) => api.post('/tasks', body),
    onSuccess: () => {
      toast.success('Task created');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setShowModal(false);
      setForm({ title: '', description: '', priority: 'NORMAL', dueDate: '', assignedToId: '', companyId: '' });
    },
    onError: () => toast.error('Failed to create task'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/tasks/${id}/status`, { status }),
    onSuccess: () => {
      toast.success('Status updated');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
    onError: () => toast.error('Failed to update status'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`),
    onSuccess: () => {
      toast.success('Task deleted');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
    onError: () => toast.error('Failed to delete task'),
  });

  const filtered = data?.filter((t: any) =>
    t.title.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(form);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">Manage your team's work and to-dos.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> New Task</button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters-bar">
            <div className="search-bar">
              <Search size={16} />
              <input type="text" placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="form-input form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="TO_DO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="DONE">Done</option>
              <option value="OVERDUE">Overdue</option>
            </select>
            <select className="form-input form-select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
              <option value="">All Priorities</option>
              <option value="URGENT">Urgent</option>
              <option value="HIGH">High</option>
              <option value="NORMAL">Normal</option>
              <option value="LOW">Low</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Due Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((task: any) => (
                  <tr key={task.id} style={{ cursor: task.slug ? 'pointer' : undefined }} onClick={() => task.slug && router.push(`/tasks/${task.slug}`)}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', color: 'var(--text-primary)' }}>
                          <CheckSquare size={14} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{task.title}</div>
                          {task.project && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>📁 {task.project.name}</div>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${PRIORITY_COLORS[task.priority] || 'badge-indigo'}`}>
                        <Flag size={10} style={{ marginRight: 4 }} />{task.priority}
                      </span>
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <select
                        className={`badge ${STATUS_COLORS[task.status] || 'badge-indigo'}`}
                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 12 }}
                        value={task.status}
                        onChange={(e) => statusMutation.mutate({ id: task.id, status: e.target.value })}
                      >
                        <option value="TO_DO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="DONE">Done</option>
                        <option value="OVERDUE">Overdue</option>
                      </select>
                    </td>
                    <td>
                      {task.assignedTo ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div className="avatar" style={{ width: 24, height: 24, fontSize: 10 }}>{task.assignedTo.name.charAt(0)}</div>
                          <span style={{ fontSize: 13 }}>{task.assignedTo.name}</span>
                        </div>
                      ) : '-'}
                    </td>
                    <td>
                      {task.dueDate ? (
                        <div style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, color: new Date(task.dueDate) < new Date() && task.status !== 'DONE' ? 'var(--danger)' : 'var(--text-secondary)' }}>
                          <Calendar size={11} />{format(new Date(task.dueDate), 'dd MMM yyyy')}
                        </div>
                      ) : '-'}
                    </td>
                    <td>
                      <button className="btn btn-icon btn-secondary" onClick={e => { e.stopPropagation(); deleteMutation.mutate(task.id); }} title="Delete"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>No tasks found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Task</h3>
              <button className="btn btn-icon btn-secondary" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Task Title *</label>
                  <input className="form-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Follow up with client..." />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Task details..." />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-input form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                      <option value="URGENT">Urgent</option>
                      <option value="HIGH">High</option>
                      <option value="NORMAL">Normal</option>
                      <option value="LOW">Low</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input className="form-input" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Assigned To</label>
                    <select className="form-input form-select" value={form.assignedToId} onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}>
                      <option value="">Me</option>
                      {users?.map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Client</label>
                    <select className="form-input form-select" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>
                      <option value="">No Client</option>
                      {companies?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>Create Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
