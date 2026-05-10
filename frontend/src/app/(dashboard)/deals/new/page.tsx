'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';

const STAGES = [
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'PROPOSAL_SENT', label: 'Proposal Sent' },
  { value: 'NEGOTIATION', label: 'Negotiation' },
  { value: 'CLOSED_WON', label: 'Closed Won' },
  { value: 'CLOSED_LOST', label: 'Closed Lost' },
];

export default function NewDealPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: '', value: '', probability: '50', stage: 'NEW',
    closeDate: '', companyId: '', assignedToId: '', notes: '',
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

  const mutation = useMutation({
    mutationFn: (body: any) => api.post('/deals', body),
    onSuccess: (res) => {
      toast.success('Deal created successfully');
      router.push(`/deals/${res.data.data.slug || res.data.data.id}`);
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to create deal'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({
      ...form,
      value: form.value ? parseFloat(form.value) : 0,
      probability: form.probability ? parseFloat(form.probability) : 0,
    });
  };

  return (
    <div style={{ maxWidth: 700 }}>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/deals">
            <button className="btn btn-icon btn-secondary"><ArrowLeft size={16} /></button>
          </Link>
          <div>
            <h1 className="page-title">New Deal</h1>
            <p className="page-subtitle">Add a new deal to track your opportunity.</p>
          </div>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div style={{ padding: 24 }}>
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: 12 }}>Deal Information</div>
              <div className="form-group">
                <label className="form-label">Deal Title *</label>
                <input className="form-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Website Redesign for Acme Corp" />
              </div>
              <div className="form-group">
                <label className="form-label">Client Company</label>
                <select className="form-input form-select" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>
                  <option value="">No Company</option>
                  {companies?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--bg-border)', paddingTop: 20, marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: 12 }}>Financials</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Deal Value (₹)</label>
                  <input className="form-input" type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="500000" />
                </div>
                <div className="form-group">
                  <label className="form-label">Win Probability (%)</label>
                  <input className="form-input" type="number" min="0" max="100" value={form.probability} onChange={(e) => setForm({ ...form, probability: e.target.value })} />
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--bg-border)', paddingTop: 20, marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: 12 }}>Pipeline Stage</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Stage</label>
                  <select className="form-input form-select" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>
                    {STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Expected Close Date</label>
                  <input className="form-input" type="date" value={form.closeDate} onChange={(e) => setForm({ ...form, closeDate: e.target.value })} />
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--bg-border)', paddingTop: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: 12 }}>Assignment</div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-input form-select" value={form.assignedToId} onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}>
                  <option value="">Assign to me</option>
                  {users?.map((u: any) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={4} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Deal requirements, stakeholders, next steps..." />
              </div>
            </div>
          </div>

          <div className="modal-footer" style={{ borderTop: '1px solid var(--bg-border)' }}>
            <Link href="/deals"><button type="button" className="btn btn-secondary">Cancel</button></Link>
            <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
              {mutation.isPending ? 'Creating...' : 'Create Deal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
