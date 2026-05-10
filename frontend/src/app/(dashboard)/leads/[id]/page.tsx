'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Mail, Phone, Building2, DollarSign, User, Edit2, Trash2, CheckCircle, X } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect, Suspense } from 'react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/ConfirmDialog';
import { format } from 'date-fns';

const STATUS_BADGE: Record<string, string> = {
  NEW: 'badge-blue', CONTACTED: 'badge-yellow',
  QUALIFIED: 'badge-green', DISQUALIFIED: 'badge-red',
};

function LeadDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const invalidId = !id || id === 'undefined';

  useEffect(() => {
    if (invalidId) router.replace('/leads');
  }, [invalidId, router]);

  useEffect(() => {
    if (searchParams.get('edit') === 'true') setEditing(true);
  }, [searchParams]);

  const { data: lead, isLoading } = useQuery({
    queryKey: ['lead', id],
    queryFn: async () => { const { data } = await api.get(`/leads/${id}`); return data.data; },
    enabled: !invalidId,
  });

  const { data: users } = useQuery({
    queryKey: ['users-select'],
    queryFn: async () => { const { data } = await api.get('/users'); return data.data; },
  });

  const { data: sources } = useQuery({
    queryKey: ['lead-sources'],
    queryFn: async () => { const { data } = await api.get('/settings/lead-sources'); return data.data; },
  });

  useEffect(() => {
    if (lead && !editing) setForm({
      name: lead.name, email: lead.email || '', phone: lead.phone || '',
      company: lead.company || '', serviceInterest: lead.serviceInterest || '',
      estimatedValue: lead.estimatedValue ?? '', status: lead.status,
      sourceId: lead.sourceId || '', assignedToId: lead.assignedToId || '',
      notes: lead.notes || '',
    });
  }, [lead, editing]);

  const updateMutation = useMutation({
    mutationFn: (body: any) => api.put(`/leads/${id}`, body),
    onSuccess: () => { toast.success('Lead updated'); qc.invalidateQueries({ queryKey: ['lead', id] }); setEditing(false); },
    onError: () => toast.error('Failed to update lead'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/leads/${id}`),
    onSuccess: () => { toast.success('Lead deleted'); router.push('/leads'); },
    onError: () => toast.error('Failed to delete lead'),
  });

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="spinner" /></div>;
  if (!lead) return <div className="empty-state"><p>Lead not found.</p></div>;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/leads"><button className="btn btn-icon btn-secondary"><ArrowLeft size={16} /></button></Link>
          <div>
            <h1 className="page-title">{lead.name}</h1>
            <p className="page-subtitle">{lead.company || 'No company'} · Added {format(new Date(lead.createdAt), 'dd MMM yyyy')}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {editing ? (
            <>
              <button className="btn btn-secondary" onClick={() => setEditing(false)}><X size={14} /> Cancel</button>
              <button className="btn btn-primary" onClick={() => updateMutation.mutate({
                ...form,
                estimatedValue: form.estimatedValue !== '' ? Number(form.estimatedValue) : null,
                sourceId: form.sourceId || null,
                assignedToId: form.assignedToId || null,
              })} disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving...' : <><CheckCircle size={14} /> Save</>}
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-secondary" onClick={() => setEditing(true)}><Edit2 size={14} /> Edit</button>
              <button className="btn btn-danger" onClick={() => setConfirmDelete(true)}><Trash2 size={14} /></button>
            </>
          )}
        </div>
      </div>

      <div className="grid-2" style={{ gap: 20 }}>
        {/* Left: Info */}
        <div className="card">
          <div className="card-header"><h3 className="card-title">Lead Information</h3>
            <span className={`badge ${STATUS_BADGE[editing ? form.status : lead.status]}`}>{editing ? form.status : lead.status}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {editing ? (
              <>
                <div className="form-group"><label className="form-label">Name *</label>
                  <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Email</label>
                    <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Company</label>
                    <input className="form-input" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Est. Value (₹)</label>
                    <input className="form-input" type="number" value={form.estimatedValue} onChange={e => setForm({ ...form, estimatedValue: e.target.value })} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Status</label>
                    <select className="form-input form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                      {['NEW', 'CONTACTED', 'QUALIFIED', 'DISQUALIFIED'].map(s => <option key={s}>{s}</option>)}
                    </select></div>
                  <div className="form-group"><label className="form-label">Source</label>
                    <select className="form-input form-select" value={form.sourceId} onChange={e => setForm({ ...form, sourceId: e.target.value })}>
                      <option value="">No Source</option>
                      {sources?.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select></div>
                </div>
                <div className="form-group"><label className="form-label">Assigned To</label>
                  <select className="form-input form-select" value={form.assignedToId} onChange={e => setForm({ ...form, assignedToId: e.target.value })}>
                    <option value="">Unassigned</option>
                    {users?.map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select></div>
                <div className="form-group"><label className="form-label">Service Interest</label>
                  <input className="form-input" value={form.serviceInterest} onChange={e => setForm({ ...form, serviceInterest: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Notes</label>
                  <textarea className="form-input" rows={4} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
              </>
            ) : (
              <>
                {[
                  { icon: Mail, label: 'Email', value: lead.email || '-' },
                  { icon: Phone, label: 'Phone', value: lead.phone || '-' },
                  { icon: Building2, label: 'Company', value: lead.company || '-' },
                  { icon: DollarSign, label: 'Est. Value', value: lead.estimatedValue ? `₹${Number(lead.estimatedValue).toLocaleString()}` : '-' },
                  { icon: User, label: 'Assigned To', value: lead.assignedTo?.name || '-' },
                  { icon: User, label: 'Source', value: lead.source?.name || '-' },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon size={15} style={{ color: 'var(--accent)' }} />
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>{value}</div>
                    </div>
                  </div>
                ))}
                {lead.serviceInterest && (
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Service Interest</div>
                    <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{lead.serviceInterest}</div>
                  </div>
                )}
                {lead.notes && (
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Notes</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, background: 'var(--bg-elevated)', padding: '10px 12px', borderRadius: 8 }}>{lead.notes}</div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right: Activity & Deal */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {lead.deal && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Converted Deal</h3></div>
              <Link href={`/deals/${lead.deal.slug || lead.deal.id}`} style={{ textDecoration: 'none' }}>
                <div style={{ padding: '12px', background: 'var(--accent-light)', borderRadius: 8, border: '1px solid rgba(124,58,237,0.2)' }}>
                  <div style={{ fontWeight: 700, color: 'var(--accent)' }}>{lead.deal.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{lead.deal.stage} · ₹{Number(lead.deal.value).toLocaleString()}</div>
                </div>
              </Link>
            </div>
          )}
          <div className="card">
            <div className="card-header"><h3 className="card-title">Timeline</h3></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {[
                { label: 'Lead Created', date: lead.createdAt, color: 'var(--accent)' },
                { label: 'Last Updated', date: lead.updatedAt, color: 'var(--info)' },
              ].map(({ label, date, color }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--bg-border)' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{label}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{format(new Date(date), 'dd MMM yyyy, HH:mm')}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-header"><h3 className="card-title">Quick Actions</h3></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {lead.email && (
                <a href={`mailto:${lead.email}`} className="btn btn-secondary" style={{ justifyContent: 'flex-start', gap: 8 }}>
                  <Mail size={14} /> Send Email
                </a>
              )}
              {lead.phone && (
                <a href={`tel:${lead.phone}`} className="btn btn-secondary" style={{ justifyContent: 'flex-start', gap: 8 }}>
                  <Phone size={14} /> Call
                </a>
              )}
              {lead.status !== 'DISQUALIFIED' && !lead.deal && (
                <Link href={`/deals/new?leadId=${lead.id}&title=${encodeURIComponent(lead.name)}`}>
                  <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'flex-start', gap: 8 }}>
                    <CheckCircle size={14} /> Convert to Deal
                  </button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete Lead"
        message={`"${lead.name}" will be permanently deleted. This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() => deleteMutation.mutate()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

export default function LeadDetailPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="spinner" /></div>}>
      <LeadDetail />
    </Suspense>
  );
}
