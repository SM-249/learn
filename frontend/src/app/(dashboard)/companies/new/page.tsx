'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';

export default function NewCompanyPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '', email: '', phone: '', website: '', industry: '',
    address: '', gstin: '', accountManagerId: '',
  });

  const { data: users } = useQuery({
    queryKey: ['users-select'],
    queryFn: async () => {
      const { data } = await api.get('/users');
      return data.data;
    },
  });

  const mutation = useMutation({
    mutationFn: (body: any) => api.post('/companies', body),
    onSuccess: (res) => {
      toast.success('Company created');
      router.push(`/companies/${res.data.data.slug || res.data.data.id}`);
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to create company'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  const INDUSTRIES = ['Technology', 'Finance', 'Healthcare', 'Manufacturing', 'Retail', 'Education', 'Real Estate', 'Consulting', 'Media', 'Other'];

  return (
    <div style={{ maxWidth: 700 }}>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/companies">
            <button className="btn btn-icon btn-secondary"><ArrowLeft size={16} /></button>
          </Link>
          <div>
            <h1 className="page-title">New Company</h1>
            <p className="page-subtitle">Add a new client organization.</p>
          </div>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div style={{ padding: 24 }}>
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: 12 }}>Company Details</div>
              <div className="form-group">
                <label className="form-label">Company Name *</label>
                <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Acme Corporation" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Industry</label>
                  <select className="form-input form-select" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })}>
                    <option value="">Select Industry</option>
                    {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GSTIN</label>
                  <input className="form-input" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} placeholder="27AAPFU0939F1ZV" />
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--bg-border)', paddingTop: 20, marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: 12 }}>Contact Info</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="info@acme.com" />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 11 2345 6789" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Website</label>
                <input className="form-input" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://acme.com" />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-input" rows={3} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="123 Business District, Mumbai, 400001" />
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--bg-border)', paddingTop: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: 12 }}>Assignment</div>
              <div className="form-group">
                <label className="form-label">Account Manager</label>
                <select className="form-input form-select" value={form.accountManagerId} onChange={(e) => setForm({ ...form, accountManagerId: e.target.value })}>
                  <option value="">Unassigned</option>
                  {users?.map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="modal-footer" style={{ borderTop: '1px solid var(--bg-border)' }}>
            <Link href="/companies"><button type="button" className="btn btn-secondary">Cancel</button></Link>
            <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
              {mutation.isPending ? 'Creating...' : 'Create Company'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
