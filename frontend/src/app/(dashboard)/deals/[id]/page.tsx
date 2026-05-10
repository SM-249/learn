'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Building2, DollarSign, Calendar, User, Edit2, Trash2, CheckCircle, X, TrendingUp, FileText, CreditCard } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import ConfirmDialog from '@/components/ConfirmDialog';

const STAGE_BADGE: Record<string, string> = {
  NEW: 'badge-blue', CONTACTED: 'badge-yellow', PROPOSAL_SENT: 'badge-indigo',
  NEGOTIATION: 'badge-orange', CLOSED_WON: 'badge-green', CLOSED_LOST: 'badge-red',
};

export default function DealDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const invalidId = !id || id === 'undefined';
  useEffect(() => { if (invalidId) router.replace('/deals'); }, [invalidId, router]);

  const { data: deal, isLoading } = useQuery({
    queryKey: ['deal', id],
    queryFn: async () => { const { data } = await api.get(`/deals/${id}`); return data.data; },
    enabled: !invalidId,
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
    if (deal) setForm({
      title: deal.title, value: deal.value || 0, probability: deal.probability || 0,
      stage: deal.stage, companyId: deal.companyId || '',
      assignedToId: deal.assignedToId || '',
      closeDate: deal.closeDate ? format(new Date(deal.closeDate), 'yyyy-MM-dd') : '',
      notes: deal.notes || '',
    });
  }, [deal]);

  const updateMutation = useMutation({
    mutationFn: (body: any) => api.put(`/deals/${id}`, body),
    onSuccess: () => { toast.success('Deal updated'); qc.invalidateQueries({ queryKey: ['deal', id] }); setEditing(false); },
    onError: () => toast.error('Failed to update deal'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/deals/${id}`),
    onSuccess: () => { toast.success('Deal deleted'); router.push('/deals'); },
    onError: () => toast.error('Failed to delete deal'),
  });

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="spinner" /></div>;
  if (!deal) return <div className="empty-state"><p>Deal not found.</p></div>;

  const STAGES = ['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST'];

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/deals"><button className="btn btn-icon btn-secondary"><ArrowLeft size={16} /></button></Link>
          <div>
            <h1 className="page-title">{deal.title}</h1>
            <p className="page-subtitle">{deal.company?.name || 'No company'} · Created {format(new Date(deal.createdAt), 'dd MMM yyyy')}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {editing ? (
            <>
              <button className="btn btn-secondary" onClick={() => setEditing(false)}><X size={14} /> Cancel</button>
              <button className="btn btn-primary" onClick={() => updateMutation.mutate(form)} disabled={updateMutation.isPending}>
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

      {/* Stage pipeline indicator */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, overflowX: 'auto', padding: '4px 0' }}>
          {STAGES.filter(s => s !== 'CLOSED_LOST').map((s, i) => {
            const stageIndex = STAGES.indexOf(deal.stage);
            const thisIndex = STAGES.indexOf(s);
            const isActive = s === deal.stage;
            const isPast = thisIndex < stageIndex && deal.stage !== 'CLOSED_LOST';
            return (
              <div key={s} style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 80 }}>
                <div style={{
                  flex: 1, padding: '8px 12px', textAlign: 'center', fontSize: 11, fontWeight: 700,
                  borderRadius: 6, cursor: 'pointer',
                  background: isActive ? 'var(--accent)' : isPast ? 'var(--accent-light)' : 'var(--bg-elevated)',
                  color: isActive ? '#fff' : isPast ? 'var(--accent)' : 'var(--text-muted)',
                  border: isActive ? '1px solid var(--accent)' : '1px solid var(--bg-border)',
                  transition: 'all 0.15s',
                }}
                  onClick={() => !editing && updateMutation.mutate({ ...form, stage: s })}
                >
                  {s.replace('_', ' ')}
                </div>
                {i < STAGES.filter(s => s !== 'CLOSED_LOST').length - 1 && (
                  <div style={{ width: 20, height: 1, background: 'var(--bg-border)', flexShrink: 0 }} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2" style={{ gap: 20 }}>
        {/* Left: Details */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Deal Details</h3>
            <span className={`badge ${STAGE_BADGE[deal.stage] || 'badge-gray'}`}>{deal.stage.replace('_', ' ')}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {editing ? (
              <>
                <div className="form-group"><label className="form-label">Title *</label>
                  <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Value (₹)</label>
                    <input className="form-input" type="number" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Probability (%)</label>
                    <input className="form-input" type="number" min="0" max="100" value={form.probability} onChange={e => setForm({ ...form, probability: e.target.value })} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Stage</label>
                    <select className="form-input form-select" value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })}>
                      {STAGES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select></div>
                  <div className="form-group"><label className="form-label">Close Date</label>
                    <input className="form-input" type="date" value={form.closeDate} onChange={e => setForm({ ...form, closeDate: e.target.value })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Company</label>
                  <select className="form-input form-select" value={form.companyId} onChange={e => setForm({ ...form, companyId: e.target.value })}>
                    <option value="">No Company</option>
                    {companies?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select></div>
                <div className="form-group"><label className="form-label">Assigned To</label>
                  <select className="form-input form-select" value={form.assignedToId} onChange={e => setForm({ ...form, assignedToId: e.target.value })}>
                    <option value="">Unassigned</option>
                    {users?.map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select></div>
                <div className="form-group"><label className="form-label">Notes</label>
                  <textarea className="form-input" rows={4} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
              </>
            ) : (
              <>
                {[
                  { icon: DollarSign, label: 'Deal Value', value: `₹${Number(deal.value).toLocaleString()}` },
                  { icon: TrendingUp, label: 'Probability', value: `${deal.probability}%` },
                  { icon: Building2, label: 'Company', value: deal.company?.name || '-' },
                  { icon: User, label: 'Assigned To', value: deal.assignedTo?.name || '-' },
                  { icon: Calendar, label: 'Close Date', value: deal.closeDate ? format(new Date(deal.closeDate), 'dd MMM yyyy') : '-' },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon size={15} style={{ color: 'var(--accent)' }} />
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                      <div style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 600 }}>{value}</div>
                    </div>
                  </div>
                ))}
                {deal.notes && (
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Notes</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, background: 'var(--bg-elevated)', padding: '10px 12px', borderRadius: 8 }}>{deal.notes}</div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right: Related */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Quotes */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Quotes ({deal.quotes?.length || 0})</h3>
              <Link href={`/quotes/new?dealId=${deal.id}`}>
                <button className="btn btn-sm btn-secondary"><FileText size={12} /> New Quote</button>
              </Link>
            </div>
            {deal.quotes?.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {deal.quotes.map((q: any) => (
                  <Link key={q.id} href={`/quotes/${q.quoteNumber}`} style={{ textDecoration: 'none' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--bg-elevated)', borderRadius: 8, border: '1px solid var(--bg-border)' }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{q.quoteNumber}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{q.title}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--success)' }}>₹{Number(q.total).toLocaleString()}</div>
                        <span className={`badge ${q.status === 'ACCEPTED' ? 'badge-green' : q.status === 'SENT' ? 'badge-blue' : 'badge-yellow'}`} style={{ fontSize: 10 }}>{q.status}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: '16px 0' }}>No quotes yet</p>
            )}
          </div>

          {/* Invoices */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Invoices ({deal.invoices?.length || 0})</h3>
              <Link href={`/invoices/new?dealId=${deal.id}`}>
                <button className="btn btn-sm btn-secondary"><CreditCard size={12} /> New Invoice</button>
              </Link>
            </div>
            {deal.invoices?.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {deal.invoices.map((inv: any) => (
                  <Link key={inv.id} href={`/invoices/${inv.invoiceNumber}`} style={{ textDecoration: 'none' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--bg-elevated)', borderRadius: 8, border: '1px solid var(--bg-border)' }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{inv.invoiceNumber}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{inv.title}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: inv.balanceDue > 0 ? 'var(--danger)' : 'var(--success)' }}>
                          ₹{Number(inv.total).toLocaleString()}
                        </div>
                        <span className={`badge ${inv.status === 'PAID' ? 'badge-green' : inv.status === 'OVERDUE' ? 'badge-red' : 'badge-yellow'}`} style={{ fontSize: 10 }}>{inv.status}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: '16px 0' }}>No invoices yet</p>
            )}
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete Deal"
        message={`"${deal.title}" will be permanently deleted. This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() => deleteMutation.mutate()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
