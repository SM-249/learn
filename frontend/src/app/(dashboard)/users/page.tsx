'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Users, Plus, Shield, UserX, UserCheck, Edit2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const ROLE_COLORS: Record<string, string> = {
  ADMIN: 'badge-red',
  MANAGER: 'badge-indigo',
  STAFF: 'badge-blue',
  VIEW: 'badge-yellow',
};

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'STAFF' });
  const [editForm, setEditForm] = useState({ name: '', role: 'STAFF', isActive: true });

  const { data, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data } = await api.get('/users');
      return data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (body: any) => api.post('/users', body),
    onSuccess: () => {
      toast.success('User created');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setShowModal(false);
      setForm({ name: '', email: '', password: '', role: 'STAFF' });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to create user'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...body }: any) => api.put(`/users/${id}`, body),
    onSuccess: () => {
      toast.success('User updated');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setEditUser(null);
    },
    onError: () => toast.error('Failed to update user'),
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/users/${id}`),
    onSuccess: () => {
      toast.success('User deactivated');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: () => toast.error('Failed to deactivate user'),
  });

  const openEdit = (user: any) => {
    setEditUser(user);
    setEditForm({ name: user.name, role: user.role, isActive: user.isActive });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users & Roles</h1>
          <p className="page-subtitle">Manage team members and access permissions.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Invite User</button>
      </div>

      {/* Role Info */}
      <div className="grid-stats" style={{ marginBottom: 20 }}>
        {[
          { role: 'ADMIN', desc: 'Full access to all features', color: 'var(--danger)' },
          { role: 'MANAGER', desc: 'Manage team & view reports', color: 'var(--accent)' },
          { role: 'STAFF', desc: 'Create and manage records', color: 'var(--info)' },
          { role: 'VIEW', desc: 'Read-only access', color: 'var(--warning)' },
        ].map((r) => (
          <div key={r.role} className="stat-card" style={{ flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Shield size={16} style={{ color: r.color }} />
              <span style={{ fontWeight: 700, color: r.color }}>{r.role}</span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.desc}</div>
            <div style={{ fontWeight: 700, fontSize: 20, color: 'var(--text-primary)' }}>
              {data?.filter((u: any) => u.role === r.role && u.isActive).length || 0}
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.map((user: any) => (
                  <tr key={user.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar" style={{ width: 36, height: 36, fontSize: 14 }}>
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{user.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className={`badge ${ROLE_COLORS[user.role] || 'badge-indigo'}`}>{user.role}</span></td>
                    <td>
                      {user.isActive
                        ? <span className="badge badge-green"><UserCheck size={11} style={{ marginRight: 3 }} />Active</span>
                        : <span className="badge badge-red"><UserX size={11} style={{ marginRight: 3 }} />Inactive</span>}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {format(new Date(user.createdAt), 'dd MMM yyyy')}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-icon btn-secondary" onClick={() => openEdit(user)} title="Edit Role"><Edit2 size={14} /></button>
                        {user.isActive && (
                          <button className="btn btn-icon btn-secondary" onClick={() => deactivateMutation.mutate(user.id)} title="Deactivate"><UserX size={14} /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!data?.length && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>No users found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Invite User</h3>
              <button className="btn btn-icon btn-secondary" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form); }}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="John Doe" />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input className="form-input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="john@company.com" />
                </div>
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input className="form-input" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min. 8 characters" />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-input form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    <option value="ADMIN">Admin</option>
                    <option value="MANAGER">Manager</option>
                    <option value="STAFF">Staff</option>
                    <option value="VIEW">View Only</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>Create User</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editUser && (
        <div className="modal-overlay" onClick={() => setEditUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit User: {editUser.name}</h3>
              <button className="btn btn-icon btn-secondary" onClick={() => setEditUser(null)}>✕</button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); updateMutation.mutate({ id: editUser.id, ...editForm }); }}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-input form-select" value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}>
                    <option value="ADMIN">Admin</option>
                    <option value="MANAGER">Manager</option>
                    <option value="STAFF">Staff</option>
                    <option value="VIEW">View Only</option>
                  </select>
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input type="checkbox" checked={editForm.isActive} onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })} />
                    <span className="form-label" style={{ margin: 0 }}>Active</span>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditUser(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={updateMutation.isPending}>Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
