'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Search, Plus, CheckSquare, Calendar, Building2, Trash2, Edit2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import ConfirmDialog from '@/components/ConfirmDialog';

const emptyForm = { name: '', description: '', companyId: '', startDate: '', endDate: '' };

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data, isLoading } = useQuery({
    queryKey: ['projects', search],
    queryFn: async () => {
      const { data } = await api.get('/projects');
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
    mutationFn: (body: any) => api.post('/projects', body),
    onSuccess: () => {
      toast.success('Project created');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      closeModal();
    },
    onError: () => toast.error('Failed to create project'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...body }: any) => api.put(`/projects/${id}`, body),
    onSuccess: () => {
      toast.success('Project updated');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      closeModal();
    },
    onError: () => toast.error('Failed to update project'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => {
      toast.success('Project deleted');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: () => toast.error('Failed to delete project'),
  });

  const openCreate = () => {
    setEditProject(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (p: any) => {
    setEditProject(p);
    setForm({
      name: p.name,
      description: p.description || '',
      companyId: p.companyId || '',
      startDate: p.startDate ? p.startDate.slice(0, 10) : '',
      endDate: p.endDate ? p.endDate.slice(0, 10) : '',
    });
    setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setEditProject(null); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editProject) updateMutation.mutate({ id: editProject.id, ...form });
    else createMutation.mutate(form);
  };

  const filtered = data?.filter((p: any) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  ) || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Track client projects and deliverables.</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> New Project</button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="search-bar" style={{ width: 300 }}>
            <Search size={16} />
            <input type="text" placeholder="Search projects..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Client</th>
                  <th>Tasks</th>
                  <th>Timeline</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((project: any) => (
                  <tr key={project.id} style={{ cursor: project.slug ? 'pointer' : undefined }} onClick={() => project.slug && router.push(`/projects/${project.slug}`)}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', color: 'var(--text-primary)' }}>
                          <CheckSquare size={14} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{project.name}</div>
                          {project.description && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{project.description.slice(0, 60)}</div>}
                        </div>
                      </div>
                    </td>
                    <td>
                      {project.company ? (
                        <Link href={`/companies/${project.company.slug || project.company.id}`} style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-primary)', textDecoration: 'none' }}>
                          <Building2 size={13} />{project.company.name}
                        </Link>
                      ) : '-'}
                    </td>
                    <td>
                      <span className="badge badge-indigo">{project._count?.tasks || 0} tasks</span>
                    </td>
                    <td>
                      {project.startDate || project.endDate ? (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={11} />
                          {project.startDate ? format(new Date(project.startDate), 'dd MMM') : '?'}
                          {' - '}
                          {project.endDate ? format(new Date(project.endDate), 'dd MMM yyyy') : 'Ongoing'}
                        </div>
                      ) : <span style={{ color: 'var(--text-muted)' }}>-</span>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }} onClick={e => e.stopPropagation()}>
                        <button className="btn btn-icon btn-secondary" onClick={() => openEdit(project)} title="Edit"><Edit2 size={14} /></button>
                        <button className="btn btn-icon btn-secondary" onClick={() => setDeleteId(project.id)} title="Delete"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>No projects found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Project"
        message="This project and all its tasks will be permanently deleted. This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => { if (deleteId) deleteMutation.mutate(deleteId); setDeleteId(null); }}
        onCancel={() => setDeleteId(null)}
      />

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editProject ? 'Edit Project' : 'New Project'}</h3>
              <button className="btn btn-icon btn-secondary" onClick={closeModal}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Project Name *</label>
                  <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Website Redesign" />
                </div>
                <div className="form-group">
                  <label className="form-label">Client</label>
                  <select className="form-input form-select" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>
                    <option value="">No Client</option>
                    {companies?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Project scope and objectives..." />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input className="form-input" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input className="form-input" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editProject ? 'Update' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
