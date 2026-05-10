'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Mail, Phone, Building2, Edit2, Trash2,
  User, Star, Save, X,
} from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function ContactDetailPage() {
  const { name } = useParams<{ name: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: contact, isLoading } = useQuery({
    queryKey: ['contact', name],
    queryFn: async () => {
      const { data } = await api.get(`/contacts/${name}`);
      return data.data;
    },
    enabled: !!name,
  });

  const { data: companies } = useQuery({
    queryKey: ['companies-select'],
    queryFn: async () => {
      const { data } = await api.get('/companies');
      return data.data;
    },
  });

  useEffect(() => {
    if (contact) {
      setForm({
        name: contact.name,
        email: contact.email || '',
        phone: contact.phone || '',
        role: contact.role || '',
        companyId: contact.companyId || '',
        isPrimary: contact.isPrimary,
      });
    }
  }, [contact]);

  const updateMutation = useMutation({
    mutationFn: (body: any) => api.put(`/contacts/${contact.id}`, body),
    onSuccess: (res) => {
      toast.success('Contact updated');
      qc.invalidateQueries({ queryKey: ['contacts'] });
      const slug = res.data.data.slug || name;
      setEditing(false);
      if (slug !== name) router.replace(`/contacts/${slug}`);
      else qc.invalidateQueries({ queryKey: ['contact', name] });
    },
    onError: () => toast.error('Failed to update contact'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/contacts/${contact.id}`),
    onSuccess: () => {
      toast.success('Contact deleted');
      qc.invalidateQueries({ queryKey: ['contacts'] });
      router.push('/contacts');
    },
    onError: () => toast.error('Failed to delete contact'),
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="empty-state">
        <User size={40} />
        <p>Contact not found.</p>
        <Link href="/contacts" className="btn btn-primary">Back to Contacts</Link>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn btn-icon btn-secondary" onClick={() => router.back()}>
            <ArrowLeft size={16} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className="avatar" style={{ width: 48, height: 48, fontSize: 20, background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
              {contact.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="page-title" style={{ marginBottom: 2 }}>{contact.name}</h1>
              <p className="page-subtitle" style={{ margin: 0 }}>
                {contact.role || 'Contact'}
                {contact.isPrimary && (
                  <span style={{ marginLeft: 8, display: 'inline-flex', alignItems: 'center', gap: 3, color: '#f59e0b', fontSize: 12 }}>
                    <Star size={11} fill="#f59e0b" /> Primary
                  </span>
                )}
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

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20 }}>
        {/* Main card */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Contact Details</h3>
          </div>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
            {editing ? (
              <>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role / Designation</label>
                    <input className="form-input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} placeholder="CEO, Manager, etc." />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <select className="form-input form-select" value={form.companyId} onChange={e => setForm({ ...form, companyId: e.target.value })}>
                    <option value="">No Company</option>
                    {companies?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.isPrimary} onChange={e => setForm({ ...form, isPrimary: e.target.checked })} />
                    <span className="form-label" style={{ margin: 0 }}>Primary Contact</span>
                  </label>
                </div>
              </>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                {[
                  { label: 'Email', value: contact.email, icon: <Mail size={14} />, href: contact.email ? `mailto:${contact.email}` : null },
                  { label: 'Phone', value: contact.phone, icon: <Phone size={14} />, href: contact.phone ? `tel:${contact.phone}` : null },
                  { label: 'Role', value: contact.role, icon: <User size={14} /> },
                  { label: 'Primary', value: contact.isPrimary ? 'Yes' : 'No', icon: <Star size={14} /> },
                ].map(({ label, value, icon, href }: any) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{label}</div>
                    {value ? (
                      href ? (
                        <a href={href} style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-primary)', textDecoration: 'none', fontWeight: 500 }}>
                          {icon}{value}
                        </a>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500 }}>{icon}{value}</div>
                      )
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>—</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Company */}
          <div className="card">
            <div className="card-header"><h3 className="card-title">Company</h3></div>
            <div style={{ padding: '16px 20px' }}>
              {contact.company ? (
                <Link
                  href={`/companies/${contact.company.slug || contact.company.id}`}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'var(--text-primary)' }}
                >
                  <div className="avatar" style={{ width: 36, height: 36, fontSize: 14, background: 'linear-gradient(135deg, #2563eb, #4f46e5)' }}>
                    {contact.company.name.charAt(0)}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600 }}>{contact.company.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
                      <Building2 size={10} /> View Profile →
                    </div>
                  </div>
                </Link>
              ) : (
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>No company linked</span>
              )}
            </div>
          </div>

          {/* Meta */}
          <div className="card">
            <div className="card-header"><h3 className="card-title">Info</h3></div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Created', value: new Date(contact.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) },
                { label: 'Updated', value: new Date(contact.updatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) },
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
        title="Delete Contact"
        message={`Are you sure you want to delete ${contact.name}? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() => deleteMutation.mutate()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
